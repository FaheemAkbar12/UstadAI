import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// POST /api/courses/enroll — enroll a student by join code
export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload || payload.role !== "student") {
      return NextResponse.json({ error: "Only students can enroll" }, { status: 403 });
    }

    const { joinCode } = await request.json();
    if (!joinCode || typeof joinCode !== "string") {
      return NextResponse.json({ error: "Join code is required" }, { status: 400 });
    }

    await connectDB();

    const course = await Course.findOne({
      joinCode: joinCode.toUpperCase().trim(),
      isActive: true,
    });

    if (!course) {
      return NextResponse.json({ error: "Invalid join code or course is no longer active" }, { status: 404 });
    }

    // Check if already enrolled
    const existing = await Enrollment.findOne({
      courseId: course._id,
      studentId: payload.userId,
    });
    if (existing) {
      return NextResponse.json({ error: "You are already enrolled in this course" }, { status: 409 });
    }

    // Check capacity
    if (course.maxCapacity) {
      const enrolledCount = await Enrollment.countDocuments({ courseId: course._id });
      if (enrolledCount >= course.maxCapacity) {
        return NextResponse.json({ error: "This course has reached maximum capacity" }, { status: 409 });
      }
    }

    const enrollment = await Enrollment.create({
      courseId: course._id,
      studentId: payload.userId,
    });

    return NextResponse.json({
      enrollment: {
        courseId: course._id.toString(),
        courseTitle: course.title,
        enrolledAt: enrollment.enrolledAt,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Enroll error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
