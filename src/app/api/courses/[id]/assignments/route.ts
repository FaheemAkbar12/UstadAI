import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Assignment from "@/models/Assignment";
import AssignmentSubmission from "@/models/AssignmentSubmission";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/assignments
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

    const assignments = await Assignment.find({ courseId: id })
      .sort({ dueDate: -1 })
      .lean();

    const assignmentIds = assignments.map((a) => a._id);
    const subCounts = await AssignmentSubmission.aggregate([
      { $match: { assignmentId: { $in: assignmentIds } } },
      { $group: { _id: "$assignmentId", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(subCounts.map((c) => [c._id.toString(), c.count]));

    // For students, check if they've submitted + include grading info
    let submittedMap = new Map<string, { grade: number | null; status: string; feedback: string }>();
    if (payload.role === "student") {
      const subs = await AssignmentSubmission.find({
        assignmentId: { $in: assignmentIds },
        studentId: payload.userId,
      }).select("assignmentId aiGrade aiGradingStatus aiFeedback").lean();
      for (const s of subs) {
        submittedMap.set(s.assignmentId.toString(), {
          grade: s.aiGrade ?? null,
          status: s.aiGradingStatus || "none",
          feedback: s.aiFeedback || "",
        });
      }
    }

    return NextResponse.json({
      assignments: assignments.map((a) => ({
        id: a._id.toString(),
        title: a.title,
        description: a.description,
        dueDate: a.dueDate,
        maxMarks: a.maxMarks,
        teacherName: a.teacherName,
        submissionCount: countMap.get(a._id.toString()) || 0,
        hasSubmitted: payload.role === "student" ? submittedMap.has(a._id.toString()) : undefined,
        submissionGrade: payload.role === "student" && submittedMap.has(a._id.toString()) ? submittedMap.get(a._id.toString()) : undefined,
        createdAt: a.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get assignments error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/courses/[id]/assignments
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

    const { title, description, dueDate, maxMarks } = await request.json();
    if (!title || !dueDate) return NextResponse.json({ error: "Title and due date required" }, { status: 400 });

    const assignment = await Assignment.create({
      courseId: id,
      teacherId: payload.userId,
      teacherName: course.teacherName,
      title,
      description: description || "",
      dueDate: new Date(dueDate),
      maxMarks: maxMarks || undefined,
    });

    return NextResponse.json({
      assignment: {
        id: assignment._id.toString(),
        title: assignment.title,
        dueDate: assignment.dueDate,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Create assignment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
