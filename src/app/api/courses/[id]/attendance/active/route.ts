import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AttendanceSession from "@/models/AttendanceSession";
import AttendanceRecord from "@/models/AttendanceRecord";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/attendance/active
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

    // Find active session that hasn't expired
    const session = await AttendanceSession.findOne({
      courseId: id,
      isActive: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 }).lean();

    if (!session) {
      // Check for expired-but-active sessions and close them
      await AttendanceSession.updateMany(
        { courseId: id, isActive: true, expiresAt: { $lte: new Date() } },
        { isActive: false }
      );
      return NextResponse.json({ active: false });
    }

    // Check if current student already marked
    let hasMarked = false;
    if (payload.role === "student") {
      const record = await AttendanceRecord.findOne({
        sessionId: session._id,
        studentId: payload.userId,
      });
      hasMarked = !!record;
    }

    const recordCount = await AttendanceRecord.countDocuments({ sessionId: session._id });

    return NextResponse.json({
      active: true,
      session: {
        id: session._id.toString(),
        title: session.title,
        expiresAt: session.expiresAt,
        remainingSeconds: Math.max(0, Math.floor((session.expiresAt.getTime() - Date.now()) / 1000)),
        recordCount,
        hasMarked,
      },
    });
  } catch (error) {
    console.error("Get active attendance error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
