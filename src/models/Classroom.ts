import mongoose, { Model } from "mongoose";

export interface IClassroom {
  teacherId: mongoose.Types.ObjectId;
  teacherName: string;
  title: string;
  courseId?: mongoose.Types.ObjectId;
  // Daily.co room provisioned for this class (private room + per-user tokens)
  dailyRoomName?: string;
  dailyRoomUrl?: string;
  isActive: boolean;
  startedAt: Date;
  endedAt?: Date;
}

const classroomSchema = new mongoose.Schema<IClassroom>(
  {
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    teacherName: { type: String, required: true },
    title: { type: String, required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course" },
    dailyRoomName: { type: String },
    dailyRoomUrl: { type: String },
    isActive: { type: Boolean, default: true },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  {
    timestamps: false,
  }
);

// Index for fast active-class lookups
classroomSchema.index({ isActive: 1, startedAt: -1 });

// overwriteModels: re-register on every module evaluation. In dev, the
// long-lived server process caches the FIRST schema registered per model
// name; without this, schema changes (e.g. new fields) are silently dropped
// by strict mode on hot reload.
const Classroom: Model<IClassroom> = mongoose.model<IClassroom>(
  "Classroom",
  classroomSchema,
  undefined,
  { overwriteModels: true }
);

export default Classroom;
