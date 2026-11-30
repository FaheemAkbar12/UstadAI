import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Assignment from "@/models/Assignment";
import AssignmentSubmission from "@/models/AssignmentSubmission";
import User from "@/models/User";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/assignments/[aId]/submit
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; aId: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "student") return NextResponse.json({ error: "Only students can submit" }, { status: 403 });

    const { id, aId } = await params;
    await connectDB();

    const assignment = await Assignment.findOne({ _id: aId, courseId: id });
    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    // Check if already submitted
    const existing = await AssignmentSubmission.findOne({ assignmentId: aId, studentId: payload.userId });
    if (existing) return NextResponse.json({ error: "You have already submitted this assignment" }, { status: 409 });

    const student = await User.findById(payload.userId).select("name");
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    const { textContent, linkUrl } = await request.json();
    if (!textContent && !linkUrl) return NextResponse.json({ error: "Please provide text content or a link" }, { status: 400 });

    const submission = await AssignmentSubmission.create({
      assignmentId: aId,
      studentId: payload.userId,
      studentName: student.name,
      textContent: textContent || "",
      linkUrl: linkUrl || "",
    });

    return NextResponse.json({
      submission: {
        id: submission._id.toString(),
        submittedAt: submission.submittedAt,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Submit assignment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
