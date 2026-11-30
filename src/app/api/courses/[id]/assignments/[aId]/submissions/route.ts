import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AssignmentSubmission from "@/models/AssignmentSubmission";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/assignments/[aId]/submissions
export async function GET(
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

    const submissions = await AssignmentSubmission.find({ assignmentId: aId })
      .sort({ submittedAt: -1 })
      .lean();

    return NextResponse.json({
      submissions: submissions.map((s) => ({
        id: s._id.toString(),
        studentName: s.studentName,
        textContent: s.textContent,
        linkUrl: s.linkUrl,
        aiGrade: s.aiGrade ?? null,
        aiFeedback: s.aiFeedback || "",
        aiGradingStatus: s.aiGradingStatus || "none",
        teacherOverride: s.teacherOverride || false,
        submittedAt: s.submittedAt,
      })),
    });
  } catch (error) {
    console.error("Get submissions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
