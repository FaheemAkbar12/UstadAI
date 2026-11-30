import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { connectDB } from "@/lib/mongodb";
import Assignment from "@/models/Assignment";
import AssignmentSubmission from "@/models/AssignmentSubmission";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/assignments/[aId]/submissions/[sId]/grade
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; aId: string; sId: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id, aId, sId } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.teacherId.toString() !== payload.userId) return NextResponse.json({ error: "Not owner" }, { status: 403 });

    const assignment = await Assignment.findOne({ _id: aId, courseId: id });
    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    const submission = await AssignmentSubmission.findById(sId);
    if (!submission || submission.assignmentId.toString() !== aId) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    // Mark as grading
    submission.aiGradingStatus = "grading";
    await submission.save();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      submission.aiGradingStatus = "error";
      submission.aiFeedback = "AI service not configured.";
      await submission.save();
      return NextResponse.json({ error: "AI service not configured" }, { status: 503 });
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
          maxOutputTokens: 800,
        },
      });

      const maxMarks = assignment.maxMarks || 10;
      const prompt = `You are an AI teaching assistant grading a student assignment.

ASSIGNMENT:
Title: ${assignment.title}
Description: ${assignment.description || "No additional instructions"}
Maximum Marks: ${maxMarks}

STUDENT SUBMISSION:
${submission.textContent || "(No text content — student submitted a link only)"}
${submission.linkUrl ? `Link: ${submission.linkUrl}` : ""}

GRADE THIS SUBMISSION. Return a JSON object with EXACTLY this schema:
{
  "grade": <number from 0 to ${maxMarks}>,
  "feedback": "<2-3 sentence overall feedback>",
  "strengths": "<1-2 things the student did well>",
  "improvements": "<1-2 specific areas to improve>"
}

Be fair, encouraging, and constructive. Grade based on relevance, completeness, accuracy, and clarity.`;

      const result = await model.generateContent(prompt);
      const raw = result.response.text().replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
      const parsed = JSON.parse(raw);

      submission.aiGrade = Math.min(Math.max(Number(parsed.grade) || 0, 0), maxMarks);
      submission.aiFeedback = JSON.stringify({
        overall: parsed.feedback || "",
        strengths: parsed.strengths || "",
        improvements: parsed.improvements || "",
      });
      submission.aiGradingStatus = "done";
      await submission.save();

      return NextResponse.json({
        grade: submission.aiGrade,
        feedback: JSON.parse(submission.aiFeedback),
        status: "done",
      });
    } catch (err) {
      console.error("AI grading error:", err);
      submission.aiGradingStatus = "error";
      submission.aiFeedback = "Grading failed. Please try again.";
      await submission.save();
      return NextResponse.json({ error: "AI grading failed" }, { status: 500 });
    }
  } catch (error) {
    console.error("Grade submission error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
