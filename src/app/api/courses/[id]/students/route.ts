import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Enrollment from "@/models/Enrollment";
import Course from "@/models/Course";
import User from "@/models/User";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]/students — list enrolled students (teacher owner only)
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
    if (!payload || payload.role !== "teacher") {
      return NextResponse.json({ error: "Only teachers can view students" }, { status: 403 });
    }

    const { id } = await params;
    await connectDB();

    // Verify ownership
    const course = await Course.findById(id).lean();
    if (!course || !course.isActive) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    if (course.teacherId.toString() !== payload.userId) {
      return NextResponse.json({ error: "You do not own this course" }, { status: 403 });
    }

    // Get enrollments with student details
    const enrollments = await Enrollment.find({ courseId: id })
      .sort({ enrolledAt: -1 })
      .lean();

    const studentIds = enrollments.map((e) => e.studentId);
    const students = await User.find({ _id: { $in: studentIds } })
      .select("name email avatar createdAt")
      .lean();

    const studentMap = new Map(students.map((s) => [s._id.toString(), s]));

    return NextResponse.json({
      students: enrollments
        .map((e) => {
          const student = studentMap.get(e.studentId.toString());
          if (!student) return null;
          return {
            id: student._id.toString(),
            name: student.name,
            email: student.email,
            avatar: student.avatar,
            enrolledAt: e.enrolledAt,
          };
        })
        .filter(Boolean),
    });
  } catch (error) {
    console.error("List students error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
