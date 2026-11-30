import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import Material from "@/models/Material";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/quiz/from-material
// Teacher picks a material and AI generates a quiz from its title + description + AI notes
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.teacherId.toString() !== payload.userId) return NextResponse.json({ error: "Not owner" }, { status: 403 });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "AI service not configured" }, { status: 503 });

    const body = await request.json();
    const materialId = body?.materialId;
    const questionCount = Math.min(body?.questionCount || 5, 10);

    // Gather material context
    let materialContext = "";
    if (materialId) {
      const material = await Material.findById(materialId).lean();
      if (!material) return NextResponse.json({ error: "Material not found" }, { status: 404 });
      materialContext = `MATERIAL: "${material.title}"
Description: ${material.description || "No description"}
AI Generated Notes: ${material.aiNotes || "No AI notes available"}`;
    } else {
      // No specific material — use all materials
      const materials = await Material.find({ courseId: id }).select("title description aiNotes").lean();
      materialContext = materials.length > 0
        ? materials.map((m) => `- "${m.title}": ${m.description || ""}${m.aiNotes ? ` (Notes: ${m.aiNotes.substring(0, 200)}...)` : ""}`).join("\n")
        : "No uploaded materials. Use the course title and description.";
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7,
        maxOutputTokens: 4000,
      },
    });

    const prompt = `You are an AI quiz generator for a learning platform. Generate exactly ${questionCount} multiple-choice questions based on the provided course material.

COURSE:
Title: ${course.title}
Subject: ${course.subject || "General"}
Description: ${course.description || "No description"}

${materialContext}

Generate ${questionCount} multiple-choice questions. Each must have exactly 4 options (A, B, C, D) with one correct answer.

Return a JSON object with EXACTLY this schema:
{
  "questions": [
    {
      "question": "<question text>",
      "options": ["<option A>", "<option B>", "<option C>", "<option D>"],
      "correctIndex": <0-3>,
      "explanation": "<1 sentence explanation>"
    }
  ]
}

Base questions on the actual material content. Vary difficulty.`;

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

        return NextResponse.json({ questions: parsed.questions.slice(0, questionCount) });
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        console.warn(`Quiz from-material attempt ${attempt + 1} failed:`, lastError.message);
      }
    }

    console.error("Quiz from-material failed after retries:", lastError);
    return NextResponse.json({ error: "Failed to generate quiz. Please try again." }, { status: 500 });
  } catch (error) {
    console.error("Quiz from-material error:", error);
    return NextResponse.json({ error: "Failed to generate quiz" }, { status: 500 });
  }
}
