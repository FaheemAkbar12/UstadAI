import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AttendanceSession from "@/models/AttendanceSession";
import AttendanceRecord from "@/models/AttendanceRecord";
import Enrollment from "@/models/Enrollment";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/attendance/history — list past (inactive) sessions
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

    const sessions = await AttendanceSession.find({ courseId: id, isActive: false })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const sessionIds = sessions.map((s) => s._id);

    // For students: check if they were present
    let wasPresentMap = new Map<string, boolean>();
    if (payload.role === "student") {
      const studentRecords = await AttendanceRecord.find({
        sessionId: { $in: sessionIds },
        studentId: payload.userId,
      }).lean();
      studentRecords.forEach((r) => wasPresentMap.set(r.sessionId.toString(), true));
    }

    // For teachers: get summary counts per session
    let summaryMap = new Map<string, { present: number; total: number }>();
    if (payload.role === "teacher") {
      const recordCounts = await AttendanceRecord.aggregate([
        { $match: { sessionId: { $in: sessionIds } } },
        { $group: { _id: "$sessionId", present: { $sum: 1 } } },
      ]);
      recordCounts.forEach((r) => {
        summaryMap.set(r._id.toString(), { present: r.present, total: 0 });
      });
      const enrolledCount = await Enrollment.countDocuments({ courseId: id });
      summaryMap.forEach((v) => { v.total = enrolledCount; });
    }

    return NextResponse.json({
      sessions: sessions.map((s) => {
        const sid = s._id.toString();
        return {
          id: sid,
          title: s.title,
          createdAt: s.createdAt,
          expiresAt: s.expiresAt,
          ...(payload.role === "student" ? { wasPresent: wasPresentMap.get(sid) || false } : {}),
          ...(payload.role === "teacher" && summaryMap.has(sid)
            ? { summary: { present: summaryMap.get(sid)!.present, absent: summaryMap.get(sid)!.total - summaryMap.get(sid)!.present, total: summaryMap.get(sid)!.total } }
            : payload.role === "teacher" ? { summary: { present: 0, absent: 0, total: 0 } } : {}),
        };
      }),
    });
  } catch (error) {
    console.error("Get attendance history error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
