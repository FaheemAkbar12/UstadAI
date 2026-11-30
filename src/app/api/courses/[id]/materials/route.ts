import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { connectDB } from "@/lib/mongodb";
import Material from "@/models/Material";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// Max upload 25MB
const MAX_FILE_SIZE = 25 * 1024 * 1024;

// GET /api/courses/[id]/materials — list all materials for a course
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(_request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const { id } = await params;
    await connectDB();

    const materials = await Material.find({ courseId: id })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      materials: materials.map((m) => ({
        id: m._id.toString(),
        title: m.title,
        description: m.description,
        fileName: m.fileName,
        fileType: m.fileType,
        fileSize: m.fileSize,
        filePath: m.filePath,
        aiNotes: m.aiNotes,
        aiNotesStatus: m.aiNotesStatus,
        teacherName: m.teacherName,
        createdAt: m.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get materials error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/courses/[id]/materials — upload a material
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher")
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.teacherId.toString() !== payload.userId)
      return NextResponse.json({ error: "Not owner" }, { status: 403 });

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const title = (formData.get("title") as string) || "";
    const description = (formData.get("description") as string) || "";

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
    if (!title.trim()) return NextResponse.json({ error: "Title required" }, { status: 400 });
    if (file.size > MAX_FILE_SIZE)
      return NextResponse.json({ error: "File too large (max 25MB)" }, { status: 400 });

    // Save file to public/uploads/
    const uploadsDir = join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const ext = file.name.split(".").pop() || "bin";
    const safeName = `${randomUUID()}.${ext}`;
    const filePath = `/uploads/${safeName}`;
    const fullPath = join(uploadsDir, safeName);

    const bytes = await file.arrayBuffer();
    await writeFile(fullPath, Buffer.from(bytes));

    const material = await Material.create({
      courseId: id,
      teacherId: payload.userId,
      teacherName: course.teacherName,
      title: title.trim(),
      description: description.trim(),
      fileName: file.name,
      fileType: file.type || "application/octet-stream",
      fileSize: file.size,
      filePath,
    });

    return NextResponse.json(
      {
        material: {
          id: material._id.toString(),
          title: material.title,
          description: material.description,
          fileName: material.fileName,
          fileType: material.fileType,
          fileSize: material.fileSize,
          filePath: material.filePath,
          aiNotes: material.aiNotes,
          aiNotesStatus: material.aiNotesStatus,
          teacherName: material.teacherName,
          createdAt: material.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload material error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
