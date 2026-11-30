import mongoose, { Model } from "mongoose";

export interface ISchedule {
  days: string[];
  time: string;
}

export interface ICourse {
  teacherId: mongoose.Types.ObjectId;
  teacherName: string;
  title: string;
  description: string;
  subject: string;
  coverColor: string;
  schedule: ISchedule;
  maxCapacity?: number;
  syllabus?: string;
  joinCode: string;
  isActive: boolean;
  createdAt: Date;
}

const courseSchema = new mongoose.Schema<ICourse>(
  {
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    teacherName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    subject: { type: String, required: true },
    coverColor: { type: String, default: "from-purple-500 to-pink-500" },
    schedule: {
      days: [{ type: String }],
      time: { type: String, default: "" },
    },
    maxCapacity: { type: Number, min: 1 },
    syllabus: { type: String, default: "" },
    joinCode: { type: String, required: true, unique: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Fast lookups
courseSchema.index({ joinCode: 1 });
courseSchema.index({ teacherId: 1, isActive: 1 });

const Course: Model<ICourse> =
  mongoose.models.Course || mongoose.model<ICourse>("Course", courseSchema);

export default Course;
