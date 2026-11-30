import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import QuizSession from "@/models/QuizSession";
import QuizResult from "@/models/QuizResult";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/[id]/quiz/session/submit — Student submits a live quiz (one attempt only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "student") return NextResponse.json({ error: "Only students can submit" }, { status: 403 });

    const { id } = await params;
    await connectDB();

    const session = await QuizSession.findOne({ courseId: id, isActive: true });
    if (!session) return NextResponse.json({ error: "No active quiz session" }, { status: 404 });

    // Check if student already attempted
    const alreadyAttempted = session.attempts.some(
      (a) => a.studentId.toString() === payload.userId
    );
    if (alreadyAttempted) {
      return NextResponse.json({ error: "You have already attempted this quiz" }, { status: 403 });
    }

    const { answers } = await request.json();
    if (!Array.isArray(answers)) {
      return NextResponse.json({ error: "Invalid answers" }, { status: 400 });
    }

    // Calculate score server-side using the full questions (with correctIndex)
    const questions = session.questions;
    const score = questions.reduce((acc: number, q: { correctIndex: number }, i: number) => {
      return acc + (answers[i] === q.correctIndex ? 1 : 0);
    }, 0);
    const total = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    // Get student name
    const User = (await import("@/models/User")).default;
    const student = await User.findById(payload.userId).select("name");
    const studentName = student?.name || "Unknown";

    // Record attempt in the session
    session.attempts.push({
      studentId: payload.userId as any,
      studentName,
      score,
      total,
      percentage,
      answers,
      submittedAt: new Date(),
    });
    await session.save();

    // Also save to QuizResult for progress tracking
    await QuizResult.create({
      courseId: id,
      studentId: payload.userId,
      studentName,
      topic: session.title,
      questions: session.questions,
      answers,
      score,
      total,
      percentage,
    });

    return NextResponse.json({
      score,
      total,
      percentage,
      // Send back the full questions with correct answers for review
      review: session.questions.map((q, i) => ({
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        yourAnswer: answers[i] ?? -1,
      })),
    });
  } catch (error) {
    console.error("Submit quiz session error:", error);
    return NextResponse.json({ error: "Failed to submit quiz" }, { status: 500 });
  }
}
