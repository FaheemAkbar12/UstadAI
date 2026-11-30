import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Classroom from "@/models/Classroom";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";
import User from "@/models/User";
import {
  createDailyRoom,
  deleteDailyRoom,
  DailyConfigError,
} from "@/lib/daily";

export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload || payload.role !== "teacher") {
      return NextResponse.json({ error: "Only teachers can start classes" }, { status: 403 });
    }

    const { title, courseId } = await request.json();

    await connectDB();

    const teacher = await User.findById(payload.userId).select("-password");
    if (!teacher) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    // End any previous active classes by this teacher, deleting their Daily
    // rooms too — otherwise the old room lingers on the account until its TTL
    const previous = await Classroom.find({
      teacherId: teacher._id,
      isActive: true,
    }).lean();
    for (const c of previous) {
      if (c.dailyRoomName) {
        await deleteDailyRoom(c.dailyRoomName).catch(() => {
          // Room may already be gone (expired/deleted) — safe to ignore
        });
      }
    }
    await Classroom.updateMany(
      { teacherId: teacher._id, isActive: true },
      { isActive: false, endedAt: new Date() }
    );

    // Provision the Daily.co room first so the classroom record always has
    // valid video credentials. Room name is derived from the classroom id.
    const classroomId = new mongoose.Types.ObjectId();
    const roomName = `ustaad-ai-${classroomId.toHexString()}`;

    let dailyRoom;
    try {
      dailyRoom = await createDailyRoom(roomName);
    } catch (err) {
      if (err instanceof DailyConfigError) {
        return NextResponse.json({ error: err.message }, { status: 503 });
      }
      console.error("Daily room creation error:", err);
      return NextResponse.json(
        { error: "Could not create the video room. Please try again." },
        { status: 502 }
      );
    }

    try {
      const classroom = await Classroom.create({
        _id: classroomId,
        teacherId: teacher._id,
        teacherName: teacher.name,
        title: title || `${teacher.name}'s Live Class`,
        courseId: courseId || undefined,
        dailyRoomName: dailyRoom.name,
        dailyRoomUrl: dailyRoom.url,
        isActive: true,
        startedAt: new Date(),
      });

      return NextResponse.json({
        classroom: {
          id: classroom._id.toString(),
          title: classroom.title,
          teacherName: classroom.teacherName,
          startedAt: classroom.startedAt,
        },
      });
    } catch (err) {
      // Don't leave an orphaned room on Daily's side if the DB write failed
      await deleteDailyRoom(dailyRoom.name).catch(() => {});
      throw err;
    }
  } catch (error) {
    console.error("Start class error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
