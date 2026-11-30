import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Classroom from "@/models/Classroom";
import User from "@/models/User";
import { verifyToken, getTokenFromCookies } from "@/lib/jwt";
import { createMeetingToken, DailyConfigError } from "@/lib/daily";

export const dynamic = "force-dynamic";

// Returns the Daily.co room URL plus a meeting token minted for the requesting
// user. The room is private, so the token is required to join. Teachers get an
// owner token, students a regular one; the token carries their display name.
export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromCookies(request.headers.get("cookie"));
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    const payload = await verifyToken(token);
    if (!payload) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

    const classroomId = request.nextUrl.searchParams.get("classroomId");
    if (!classroomId) {
      return NextResponse.json({ error: "classroomId is required" }, { status: 400 });
    }

    await connectDB();

    const classroom = await Classroom.findById(classroomId).lean();
    if (
      !classroom ||
      !classroom.isActive ||
      !classroom.dailyRoomName ||
      !classroom.dailyRoomUrl
    ) {
      return NextResponse.json(
        { error: "Class not found or already ended" },
        { status: 404 }
      );
    }

    // The JWT payload doesn't carry the display name, so fetch it
    const user = await User.findById(payload.userId).select("name").lean();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const isTeacher = payload.role === "teacher";
    let meetingToken: string;
    try {
      meetingToken = await createMeetingToken({
        roomName: classroom.dailyRoomName,
        userName: user.name,
        isOwner: isTeacher,
      });
    } catch (err) {
      if (err instanceof DailyConfigError) {
        return NextResponse.json({ error: err.message }, { status: 503 });
      }
      console.error("Meeting token error:", err);
      return NextResponse.json(
        { error: "Could not prepare the video room" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      url: classroom.dailyRoomUrl,
      token: meetingToken,
      teacherName: classroom.teacherName,
    });
  } catch (error) {
    console.error("Get room error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
