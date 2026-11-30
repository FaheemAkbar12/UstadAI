import mongoose, { Model } from "mongoose";

export interface IAttendanceSession {
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  title: string;
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
}

const sessionSchema = new mongoose.Schema<IAttendanceSession>(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, default: "Attendance" },
    expiresAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

sessionSchema.index({ courseId: 1, isActive: 1 });

const AttendanceSession: Model<IAttendanceSession> =
  mongoose.models.AttendanceSession ||
  mongoose.model<IAttendanceSession>("AttendanceSession", sessionSchema);

export default AttendanceSession;
