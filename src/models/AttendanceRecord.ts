import mongoose, { Model } from "mongoose";

export interface IAttendanceRecord {
  sessionId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  markedAt: Date;
}

const recordSchema = new mongoose.Schema<IAttendanceRecord>(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: "AttendanceSession", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    markedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

recordSchema.index({ sessionId: 1, studentId: 1 }, { unique: true });

const AttendanceRecord: Model<IAttendanceRecord> =
  mongoose.models.AttendanceRecord ||
  mongoose.model<IAttendanceRecord>("AttendanceRecord", recordSchema);

export default AttendanceRecord;
