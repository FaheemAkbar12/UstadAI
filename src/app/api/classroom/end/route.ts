import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Classroom from "@/models/Classroom";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";
import { deleteDailyRoom } from "@/lib/daily";

export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 });
    }

    const { classroomId } = await request.json();

    await connectDB();

    if (classroomId) {
      // Delete the Daily room (if any) so it doesn't linger on the account.
      // Rooms created before the Daily migration have no room stored.
      const classroom = await Classroom.findById(classroomId).lean();
      if (classroom?.dailyRoomName) {
        await deleteDailyRoom(classroom.dailyRoomName).catch((err) => {
          console.error("Daily room deletion error:", err);
        });
      }
      await Classroom.findByIdAndUpdate(classroomId, {
        isActive: false,
        endedAt: new Date(),
      });
    } else {
      // End all active classes for this teacher
      const active = await Classroom.find({
        teacherId: payload.userId,
        isActive: true,
      }).lean();
      for (const c of active) {
        if (c.dailyRoomName) {
          await deleteDailyRoom(c.dailyRoomName).catch(() => {});
        }
      }
      await Classroom.updateMany(
        { teacherId: payload.userId, isActive: true },
        { isActive: false, endedAt: new Date() }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("End class error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
