import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AttendanceSession from "@/models/AttendanceSession";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/attendance/open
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

    const { durationMinutes, title } = await request.json();
    if (!durationMinutes || durationMinutes < 1) return NextResponse.json({ error: "Duration must be at least 1 minute" }, { status: 400 });

    // Close any existing active sessions for this course
    await AttendanceSession.updateMany(
      { courseId: id, isActive: true },
      { isActive: false }
    );

    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

    const session = await AttendanceSession.create({
      courseId: id,
      teacherId: payload.userId,
      title: title || "Attendance",
      expiresAt,
    });

    return NextResponse.json({
      session: {
        id: session._id.toString(),
        title: session.title,
        expiresAt: session.expiresAt,
        isActive: true,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Open attendance error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
