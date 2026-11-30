import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// Generate a 6-character alphanumeric join code
function generateJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// POST /api/courses — create a new course (teacher only)
export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") {
      return NextResponse.json({ error: "Only teachers can create courses" }, { status: 403 });
    }

    const body = await request.json();
    const { title, description, subject, coverColor, schedule, maxCapacity, syllabus } = body;

    if (!title || !subject) {
      return NextResponse.json(
        { error: "Title and subject are required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Generate unique join code (retry if collision)
    let joinCode = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      joinCode = generateJoinCode();
      const existing = await Course.findOne({ joinCode });
      if (!existing) break;
    }

    // Get teacher name from JWT or fetch from DB
    const User = (await import("@/models/User")).default;
    const teacher = await User.findById(payload.userId).select("name");
    if (!teacher) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    const course = await Course.create({
      teacherId: payload.userId,
      teacherName: teacher.name,
      title,
      description: description || "",
      subject,
      coverColor: coverColor || "from-purple-500 to-pink-500",
      schedule: schedule || { days: [], time: "" },
      maxCapacity: maxCapacity || undefined,
      syllabus: syllabus || "",
      joinCode,
    });

    return NextResponse.json({
      course: {
        id: course._id.toString(),
        title: course.title,
        subject: course.subject,
        joinCode: course.joinCode,
        coverColor: course.coverColor,
        createdAt: course.createdAt,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Create course error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/courses — list courses
// Teacher: own courses | Student: enrolled courses
export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    await connectDB();

    if (payload.role === "teacher") {
      const courses = await Course.find({
        teacherId: payload.userId,
        isActive: true,
      })
        .sort({ createdAt: -1 })
        .lean();

      // Get enrollment counts for each course
      const courseIds = courses.map((c) => c._id);
      const counts = await Enrollment.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]);
      const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

      return NextResponse.json({
        courses: courses.map((c) => ({
          id: c._id.toString(),
          title: c.title,
          description: c.description,
          subject: c.subject,
          coverColor: c.coverColor,
          schedule: c.schedule,
          maxCapacity: c.maxCapacity,
          joinCode: c.joinCode,
          enrolledCount: countMap.get(c._id.toString()) || 0,
          createdAt: c.createdAt,
        })),
      });
    } else {
      // Student: get enrolled courses
      const enrollments = await Enrollment.find({ studentId: payload.userId })
        .sort({ enrolledAt: -1 })
        .lean();

      const courseIds = enrollments.map((e) => e.courseId);
      const courses = await Course.find({ _id: { $in: courseIds }, isActive: true })
        .sort({ createdAt: -1 })
        .lean();

      // Get enrollment counts
      const counts = await Enrollment.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]);
      const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

      return NextResponse.json({
        courses: courses.map((c) => ({
          id: c._id.toString(),
          title: c.title,
          description: c.description,
          subject: c.subject,
          coverColor: c.coverColor,
          schedule: c.schedule,
          teacherName: c.teacherName,
          enrolledCount: countMap.get(c._id.toString()) || 0,
          maxCapacity: c.maxCapacity,
          createdAt: c.createdAt,
        })),
      });
    }
  } catch (error) {
    console.error("List courses error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
