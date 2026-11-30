import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Notice from "@/models/Notice";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/notices
export async function GET(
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

    const notices = await Notice.find({ courseId: id })
      .sort({ isPinned: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      notices: notices.map((n) => ({
        id: n._id.toString(),
        title: n.title,
        content: n.content,
        isPinned: n.isPinned,
        teacherName: n.teacherName,
        createdAt: n.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get notices error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/courses/[id]/notices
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

    const { title, content, isPinned } = await request.json();
    if (!title || !content) return NextResponse.json({ error: "Title and content required" }, { status: 400 });

    const notice = await Notice.create({
      courseId: id,
      teacherId: payload.userId,
      teacherName: course.teacherName,
      title,
      content,
      isPinned: !!isPinned,
    });

    return NextResponse.json({
      notice: {
        id: notice._id.toString(),
        title: notice.title,
        content: notice.content,
        isPinned: notice.isPinned,
        teacherName: notice.teacherName,
        createdAt: notice.createdAt,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Create notice error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
