import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AttendanceSession from "@/models/AttendanceSession";
import AttendanceRecord from "@/models/AttendanceRecord";
import Enrollment from "@/models/Enrollment";
import User from "@/models/User";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/attendance/[sessionId]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; sessionId: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id, sessionId } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.teacherId.toString() !== payload.userId) return NextResponse.json({ error: "Not owner" }, { status: 403 });

    const session = await AttendanceSession.findOne({ _id: sessionId, courseId: id }).lean();
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    const records = await AttendanceRecord.find({ sessionId }).lean();
    const presentIds = new Set(records.map((r) => r.studentId.toString()));

    // Get enrolled students
    const enrollments = await Enrollment.find({ courseId: id }).lean();
    const studentIds = enrollments.map((e) => e.studentId);
    const students = await User.find({ _id: { $in: studentIds } }).select("name email").lean();

    return NextResponse.json({
      session: {
        id: session._id.toString(),
        title: session.title,
        expiresAt: session.expiresAt,
        isActive: session.isActive,
        createdAt: session.createdAt,
      },
      students: students.map((s) => ({
        id: s._id.toString(),
        name: s.name,
        email: s.email,
        present: presentIds.has(s._id.toString()),
        markedAt: records.find((r) => r.studentId.toString() === s._id.toString())?.markedAt || null,
      })),
      summary: {
        total: students.length,
        present: presentIds.size,
        absent: students.length - presentIds.size,
      },
    });
  } catch (error) {
    console.error("Get attendance session error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
