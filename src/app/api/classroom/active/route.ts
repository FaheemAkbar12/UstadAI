import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Classroom from "@/models/Classroom";
import Enrollment from "@/models/Enrollment";
import Course from "@/models/Course";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// Auto-close classrooms older than 4 hours (stale sessions where teacher left without ending)
const MAX_CLASS_DURATION_MS = 4 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    await connectDB();

    // Auto-close stale classrooms that have been active for more than 4 hours
    const staleThreshold = new Date(Date.now() - MAX_CLASS_DURATION_MS);
    await Classroom.updateMany(
      { isActive: true, startedAt: { $lt: staleThreshold } },
      { isActive: false, endedAt: new Date() }
    );

    // Find the most recent active classroom
    const query: Record<string, unknown> = { isActive: true };

    // For students, only show classrooms relevant to them:
    // - classes started for a course they're enrolled in, OR
    // - quick-started classes (no course) by any teacher of their enrolled
    //   courses. Without this, course-less classes from the teacher dashboard
    //   would never appear in the student panel.
    if (payload.role === "student") {
      const enrollments = await Enrollment.find({ studentId: payload.userId }).lean();
      const enrolledCourseIds = enrollments.map((e) => e.courseId.toString());
      if (enrolledCourseIds.length === 0) {
        return NextResponse.json({ active: false });
      }
      const enrolledCourses = await Course.find({
        _id: { $in: enrolledCourseIds },
      })
        .select("teacherId")
        .lean();
      const teacherIds = [
        ...new Set(enrolledCourses.map((c) => c.teacherId)),
      ];
      query.$or = [
        { courseId: { $in: enrolledCourseIds } },
        // courseId: null matches both missing and null fields in MongoDB
        { courseId: null, teacherId: { $in: teacherIds } },
      ];
    }

    const classroom = await Classroom.findOne(query)
      .sort({ startedAt: -1 })
      .lean();

    if (!classroom) {
      return NextResponse.json({ active: false });
    }

    return NextResponse.json({
      active: true,
      classroom: {
        id: classroom._id.toString(),
        title: classroom.title,
        teacherName: classroom.teacherName,
        courseId: classroom.courseId ? classroom.courseId.toString() : null,
        startedAt: classroom.startedAt,
      },
    });
  } catch (error) {
    console.error("Active class check error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
