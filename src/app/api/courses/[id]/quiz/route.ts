import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import Material from "@/models/Material";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/quiz — generate MCQ quiz from course content
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const course = await Course.findById(id).lean();
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "AI service not configured" }, { status: 503 });
    }

    // Gather context: course info + material titles/descriptions
    const materials = await Material.find({ courseId: id }).select("title description").lean();
    const materialSummary = materials.length > 0
      ? materials.map((m) => `- ${m.title}${m.description ? `: ${m.description}` : ""}`).join("\n")
      : "No uploaded materials.";

    const body = await request.json();
    const topic = body?.topic?.trim() || "";

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.8,
        maxOutputTokens: 4000,
      },
    });

    const prompt = `You are an AI quiz generator for a learning platform. Generate exactly 5 multiple-choice questions for a student.

COURSE:
Title: ${course.title}
Subject: ${course.subject || "General"}
Description: ${course.description || "No description"}
Syllabus: ${course.syllabus || "Not specified"}

COURSE MATERIALS:
${materialSummary}

${topic ? `FOCUS TOPIC: ${topic}` : "Cover the course broadly based on the title and description above."}

Generate 5 multiple-choice questions. Each question must have exactly 4 options (A, B, C, D) with one correct answer.

Return a JSON object with EXACTLY this schema:
{
  "questions": [
    {
      "question": "<question text>",
      "options": ["<option A>", "<option B>", "<option C>", "<option D>"],
      "correctIndex": <0-3, index of the correct option>,
      "explanation": "<1 sentence explaining why the correct answer is right>"
    }
  ]
}

Make questions educational, clear, and at an appropriate difficulty level. Vary difficulty across the 5 questions.`;

    // Retry up to 2 times for transient failures or truncated JSON
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        const raw = result.response.text().replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
        const parsed = JSON.parse(raw);

        if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
          lastError = new Error("No questions in response");
          continue;
        }

        return NextResponse.json({ questions: parsed.questions.slice(0, 5) });
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        console.warn(`Quiz generation attempt ${attempt + 1} failed:`, lastError.message);
      }
    }

    console.error("Quiz generation failed after retries:", lastError);
    return NextResponse.json({ error: "Failed to generate quiz. Please try again." }, { status: 500 });
  } catch (error) {
    console.error("Quiz generation error:", error);
    return NextResponse.json({ error: "Failed to generate quiz" }, { status: 500 });
  }
}
