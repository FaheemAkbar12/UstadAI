import mongoose, { Model } from "mongoose";

export interface INotice {
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  teacherName: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: Date;
}

const noticeSchema = new mongoose.Schema<INotice>(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    teacherName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

noticeSchema.index({ courseId: 1, createdAt: -1 });

const Notice: Model<INotice> =
  mongoose.models.Notice || mongoose.model<INotice>("Notice", noticeSchema);

export default Notice;
