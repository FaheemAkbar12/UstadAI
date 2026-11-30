import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import QuizResult from "@/models/QuizResult";
import AssignmentSubmission from "@/models/AssignmentSubmission";
import Assignment from "@/models/Assignment";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/progress — aggregated student progress
// Returns per-student: quiz averages, assignment grades, overall average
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

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

    // Get all quiz results for this course
    const quizResults = await QuizResult.find({ courseId: id }).lean();

    // Get all graded assignment submissions for this course
    const assignments = await Assignment.find({ courseId: id }).lean();
    const assignmentIds = assignments.map((a) => a._id);
    const submissions = await AssignmentSubmission.find({
      assignmentId: { $in: assignmentIds },
      aiGradingStatus: "done",
    }).lean();

    // Aggregate per student
    const studentMap = new Map<string, {
      studentName: string;
      quizzes: { score: number; total: number; percentage: number; topic: string; date: string }[];
      assignments: { title: string; grade: number; maxMarks: number; percentage: number; date: string }[];
      quizAverage: number;
      assignmentAverage: number;
      overallAverage: number;
      totalQuizzes: number;
      totalAssignments: number;
    }>();

    // Process quiz results
    for (const qr of quizResults) {
      const sid = qr.studentId.toString();
      if (!studentMap.has(sid)) {
        studentMap.set(sid, {
          studentName: qr.studentName,
          quizzes: [],
          assignments: [],
          quizAverage: 0,
          assignmentAverage: 0,
          overallAverage: 0,
          totalQuizzes: 0,
          totalAssignments: 0,
        });
      }
      const s = studentMap.get(sid)!;
      s.quizzes.push({
        score: qr.score,
        total: qr.total,
        percentage: qr.percentage,
        topic: qr.topic || "General",
        date: qr.createdAt.toISOString(),
      });
    }

    // Process graded assignment submissions
    for (const sub of submissions) {
      const sid = sub.studentId.toString();
      const assignment = assignments.find((a) => a._id.toString() === sub.assignmentId.toString());
      if (!assignment || sub.aiGrade === null || sub.aiGrade === undefined) continue;
      const maxMarks = assignment.maxMarks || 10;
      const percentage = Math.round((sub.aiGrade / maxMarks) * 100);

      if (!studentMap.has(sid)) {
        studentMap.set(sid, {
          studentName: sub.studentName,
          quizzes: [],
          assignments: [],
          quizAverage: 0,
          assignmentAverage: 0,
          overallAverage: 0,
          totalQuizzes: 0,
          totalAssignments: 0,
        });
      }
      const s = studentMap.get(sid)!;
      s.assignments.push({
        title: assignment.title,
        grade: sub.aiGrade,
        maxMarks,
        percentage,
        date: sub.submittedAt.toISOString(),
      });
    }

    // Calculate averages
    const students = Array.from(studentMap.entries()).map(([studentId, data]) => {
      const quizAvg = data.quizzes.length > 0
        ? Math.round(data.quizzes.reduce((a, q) => a + q.percentage, 0) / data.quizzes.length)
        : 0;
      const assignAvg = data.assignments.length > 0
        ? Math.round(data.assignments.reduce((a, s) => a + s.percentage, 0) / data.assignments.length)
        : 0;

      // Overall: weighted average of quiz and assignment percentages
      const totalAssessments = data.quizzes.length + data.assignments.length;
      const overall = totalAssessments > 0
        ? Math.round(
            (data.quizzes.reduce((a, q) => a + q.percentage, 0) +
             data.assignments.reduce((a, s) => a + s.percentage, 0)) / totalAssessments
          )
        : 0;

      return {
        studentId,
        studentName: data.studentName,
        quizzes: data.quizzes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        assignments: data.assignments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        quizAverage: quizAvg,
        assignmentAverage: assignAvg,
        overallAverage: overall,
        totalQuizzes: data.quizzes.length,
        totalAssignments: data.assignments.length,
      };
    });

    // Sort by overall average descending
    students.sort((a, b) => b.overallAverage - a.overallAverage);

    // Course-level stats
    const totalStudents = students.length;
    const classAverage = totalStudents > 0
      ? Math.round(students.reduce((a, s) => a + s.overallAverage, 0) / totalStudents)
      : 0;

    return NextResponse.json({ students, totalStudents, classAverage });
  } catch (error) {
    console.error("Progress API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
