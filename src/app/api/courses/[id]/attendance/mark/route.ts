import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AttendanceSession from "@/models/AttendanceSession";
import AttendanceRecord from "@/models/AttendanceRecord";
import User from "@/models/User";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/attendance/mark
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "student") return NextResponse.json({ error: "Only students can mark" }, { status: 403 });

    const { id } = await params;
    await connectDB();

    // Find active, non-expired session
    const session = await AttendanceSession.findOne({
      courseId: id,
      isActive: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!session) {
      return NextResponse.json({ error: "No active attendance session or it has expired" }, { status: 404 });
    }

    // Check if already marked
    const existing = await AttendanceRecord.findOne({
      sessionId: session._id,
      studentId: payload.userId,
    });
    if (existing) return NextResponse.json({ error: "Already marked" }, { status: 409 });

    const student = await User.findById(payload.userId).select("name");
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    await AttendanceRecord.create({
      sessionId: session._id,
      studentId: payload.userId,
    });

    return NextResponse.json({ success: true, message: "Attendance marked!" });
  } catch (error) {
    console.error("Mark attendance error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
