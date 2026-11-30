import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import QuizSession from "@/models/QuizSession";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/quiz/session/end — Teacher ends the active quiz session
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
    if (course.teacherId.toString() !== payload.userId) return NextResponse.json({ error: "Not the course owner" }, { status: 403 });

    const result = await QuizSession.updateMany(
      { courseId: id, isActive: true },
      { isActive: false }
    );

    return NextResponse.json({ ended: true, deactivatedCount: result.modifiedCount });
  } catch (error) {
    console.error("End quiz session error:", error);
    return NextResponse.json({ error: "Failed to end quiz session" }, { status: 500 });
  }
}
