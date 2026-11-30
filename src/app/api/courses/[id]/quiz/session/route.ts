import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import QuizSession from "@/models/QuizSession";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/quiz/session — Teacher publishes a live quiz session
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

    const { questions, title } = await request.json();
    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: "No questions provided" }, { status: 400 });
    }

    // Deactivate any existing active session for this course
    await QuizSession.updateMany({ courseId: id, isActive: true }, { isActive: false });

    const session = await QuizSession.create({
      courseId: id,
      teacherId: payload.userId,
      title: title || course.title + " Quiz",
      questions,
      isActive: true,
      attempts: [],
    });

    return NextResponse.json({
      session: {
        id: session._id.toString(),
        title: session.title,
        questionCount: session.questions.length,
        isActive: true,
        createdAt: session.createdAt,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Publish quiz session error:", error);
    return NextResponse.json({ error: "Failed to publish quiz session" }, { status: 500 });
  }
}

// GET /api/courses/[id]/quiz/session — Get the active quiz session
// Teachers see full details + all attempts
// Students see questions only if they haven't attempted yet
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

    const session = await QuizSession.findOne({ courseId: id, isActive: true }).lean();
    if (!session) return NextResponse.json({ active: false });

    const alreadyAttempted = session.attempts.some(
      (a) => a.studentId.toString() === payload.userId
    );

    if (payload.role === "teacher") {
      // Teacher sees everything
      return NextResponse.json({
        active: true,
        session: {
          id: session._id.toString(),
          title: session.title,
          questions: session.questions,
          isActive: session.isActive,
          createdAt: session.createdAt,
          attempts: session.attempts.map((a) => ({
            studentName: a.studentName,
            score: a.score,
            total: a.total,
            percentage: a.percentage,
            submittedAt: a.submittedAt,
          })),
          alreadyAttempted: false,
        },
      });
    }

    // Student view
    return NextResponse.json({
      active: true,
      session: {
        id: session._id.toString(),
        title: session.title,
        questionCount: session.questions.length,
        isActive: session.isActive,
        alreadyAttempted,
        // Only send questions if student hasn't attempted yet
        questions: alreadyAttempted ? [] : session.questions.map((q) => ({
          question: q.question,
          options: q.options,
          // Don't send correctIndex or explanation to students
        })),
      },
    });
  } catch (error) {
    console.error("Get quiz session error:", error);
    return NextResponse.json({ error: "Failed to get quiz session" }, { status: 500 });
  }
}
