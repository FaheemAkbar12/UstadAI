import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Assignment from "@/models/Assignment";
import AssignmentSubmission from "@/models/AssignmentSubmission";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// DELETE /api/courses/[id]/assignments/[aId]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; aId: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id, aId } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    if (course.teacherId.toString() !== payload.userId) return NextResponse.json({ error: "Not owner" }, { status: 403 });

    await Assignment.deleteOne({ _id: aId, courseId: id });
    await AssignmentSubmission.deleteMany({ assignmentId: aId });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete assignment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
