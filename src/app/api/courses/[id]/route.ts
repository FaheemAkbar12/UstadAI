import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id] — course details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const { id } = await params;
    await connectDB();

    const course = await Course.findById(id).lean();
    if (!course || !course.isActive) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    const enrolledCount = await Enrollment.countDocuments({ courseId: id });
    const isEnrolled = await Enrollment.findOne({
      courseId: id,
      studentId: payload.userId,
    }).then((e) => !!e);

    return NextResponse.json({
      course: {
        id: course._id.toString(),
        title: course.title,
        description: course.description,
        subject: course.subject,
        coverColor: course.coverColor,
        schedule: course.schedule,
        maxCapacity: course.maxCapacity,
        syllabus: course.syllabus,
        joinCode: course.joinCode,
        teacherId: course.teacherId.toString(),
        teacherName: course.teacherName,
        enrolledCount,
        isEnrolled,
        isOwner: payload.role === "teacher" && course.teacherId.toString() === payload.userId,
        createdAt: course.createdAt,
      },
    });
  } catch (error) {
    console.error("Get course error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT /api/courses/[id] — update course (teacher owner only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") {
      return NextResponse.json({ error: "Only teachers can update courses" }, { status: 403 });
    }

    const { id } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course || !course.isActive) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (course.teacherId.toString() !== payload.userId) {
      return NextResponse.json({ error: "You do not own this course" }, { status: 403 });
    }

    const body = await request.json();
    const allowedFields = [
      "title", "description", "subject", "coverColor",
      "schedule", "maxCapacity", "syllabus",
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        (course as unknown as Record<string, unknown>)[field] = body[field];
      }
    }

    await course.save();

    return NextResponse.json({
      course: {
        id: course._id.toString(),
        title: course.title,
        description: course.description,
        subject: course.subject,
        coverColor: course.coverColor,
        schedule: course.schedule,
        maxCapacity: course.maxCapacity,
        syllabus: course.syllabus,
        joinCode: course.joinCode,
      },
    });
  } catch (error) {
    console.error("Update course error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/courses/[id] — soft-delete course (teacher owner only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") {
      return NextResponse.json({ error: "Only teachers can delete courses" }, { status: 403 });
    }

    const { id } = await params;
    await connectDB();

    const course = await Course.findById(id);
    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    if (course.teacherId.toString() !== payload.userId) {
      return NextResponse.json({ error: "You do not own this course" }, { status: 403 });
    }

    course.isActive = false;
    await course.save();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete course error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
