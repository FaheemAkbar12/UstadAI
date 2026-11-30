import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import QuizResult from "@/models/QuizResult";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/quiz/results — list quiz results for a course
// Teachers see all students; students see only their own.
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

    // Teachers see all; students see only their own
    const filter: Record<string, unknown> = { courseId: id };
    if (payload.role === "student") {
      filter.studentId = payload.userId;
    }

    const results = await QuizResult.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      results: results.map((r) => ({
        id: r._id.toString(),
        studentId: r.studentId.toString(),
        studentName: r.studentName,
        topic: r.topic,
        score: r.score,
        total: r.total,
        percentage: r.percentage,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get quiz results error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/courses/[id]/quiz/results — save a quiz result (students only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "student") return NextResponse.json({ error: "Only students can submit quizzes" }, { status: 403 });

    const { id } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

    const { questions, answers, topic } = await request.json();

    if (!Array.isArray(questions) || !Array.isArray(answers)) {
      return NextResponse.json({ error: "Invalid quiz data" }, { status: 400 });
    }

    const score = questions.reduce((acc: number, q: { correctIndex: number }, i: number) => {
      return acc + (answers[i] === q.correctIndex ? 1 : 0);
    }, 0);
    const total = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    // Get student name
    const User = (await import("@/models/User")).default;
    const student = await User.findById(payload.userId).select("name");

    const result = await QuizResult.create({
      courseId: id,
      studentId: payload.userId,
      studentName: student?.name || "Unknown",
      topic: topic || "",
      questions,
      answers,
      score,
      total,
      percentage,
    });

    return NextResponse.json({
      result: {
        id: result._id.toString(),
        score: result.score,
        total: result.total,
        percentage: result.percentage,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Save quiz result error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
