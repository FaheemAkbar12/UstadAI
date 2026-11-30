import { NextRequest, NextResponse } from "next/server";
import { unlink } from "fs/promises";
import { join } from "path";
import { connectDB } from "@/lib/mongodb";
import Material from "@/models/Material";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const dynamic = "force-dynamic";

// DELETE /api/courses/[id]/materials/[materialId]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; materialId: string }> }
) {
  try {
    const token = getTokenFromCookies(_request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher")
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id, materialId } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.teacherId.toString() !== payload.userId)
      return NextResponse.json({ error: "Not owner" }, { status: 403 });

    const material = await Material.findById(materialId);
    if (!material) return NextResponse.json({ error: "Material not found" }, { status: 404 });
    if (material.courseId.toString() !== id)
      return NextResponse.json({ error: "Wrong course" }, { status: 403 });

    // Delete file from disk
    try {
      const fullPath = join(process.cwd(), "public", material.filePath);
      await unlink(fullPath);
    } catch {
      // File may already be missing — that's OK
    }

    await Material.findByIdAndDelete(materialId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete material error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/courses/[id]/materials/[materialId] — generate AI notes
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; materialId: string }> }
) {
  try {
    const token = getTokenFromCookies(_request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher")
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id, materialId } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.teacherId.toString() !== payload.userId)
      return NextResponse.json({ error: "Not owner" }, { status: 403 });

    const material = await Material.findById(materialId);
    if (!material) return NextResponse.json({ error: "Material not found" }, { status: 404 });

    // Mark as generating
    material.aiNotesStatus = "generating";
    await material.save();

    // Generate notes using Gemini
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      material.aiNotesStatus = "error";
      material.aiNotes = "AI service not configured.";
      await material.save();
      return NextResponse.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      // Build prompt from material title + description + file name
      const prompt = `You are an AI teaching assistant. Generate clear, well-structured study notes from the following course material.

Material Title: ${material.title}
Description: ${material.description || "No description provided"}
File Name: ${material.fileName}
File Type: ${material.fileType}
Course: ${course.title} (${course.subject})

Create comprehensive notes that a student can use to study. Format as clean markdown with:
- A clear heading
- Key concepts and definitions
- Bullet-point summaries
- Important points to remember
- Example applications if relevant

Keep notes educational, clear, and well-organized. Focus on what a student would need to know from this material.`;

      const result = await model.generateContent(prompt);
      const notes = result.response.text();

      material.aiNotes = notes;
      material.aiNotesStatus = "done";
      await material.save();

      return NextResponse.json({ notes, status: "done" });
    } catch (genError) {
      console.error("Gemini note generation error:", genError);
      material.aiNotesStatus = "error";
      material.aiNotes = "Failed to generate notes. Please try again.";
      await material.save();
      return NextResponse.json({ error: "Note generation failed" }, { status: 500 });
    }
  } catch (error) {
    console.error("Generate notes error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
