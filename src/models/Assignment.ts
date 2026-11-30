import mongoose, { Model } from "mongoose";

export interface IAssignment {
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  teacherName: string;
  title: string;
  description: string;
  dueDate: Date;
  maxMarks?: number;
  createdAt: Date;
}

const assignmentSchema = new mongoose.Schema<IAssignment>(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    teacherName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    dueDate: { type: Date, required: true },
    maxMarks: { type: Number, min: 1 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

assignmentSchema.index({ courseId: 1, dueDate: -1 });

const Assignment: Model<IAssignment> =
  mongoose.models.Assignment || mongoose.model<IAssignment>("Assignment", assignmentSchema);

export default Assignment;
