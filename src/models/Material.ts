import mongoose, { Model } from "mongoose";

export interface IMaterial {
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  teacherName: string;
  title: string;
  description: string;
  fileName: string;
  fileType: string;     // MIME type
  fileSize: number;     // bytes
  filePath: string;     // relative to /public (e.g. /uploads/abc123.pdf)
  aiNotes: string;      // AI-generated structured notes (markdown)
  aiNotesStatus: "none" | "generating" | "done" | "error";
  createdAt: Date;
}

const materialSchema = new mongoose.Schema<IMaterial>(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    teacherName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    fileName: { type: String, required: true },
    fileType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    filePath: { type: String, required: true },
    aiNotes: { type: String, default: "" },
    aiNotesStatus: {
      type: String,
      enum: ["none", "generating", "done", "error"],
      default: "none",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

materialSchema.index({ courseId: 1, createdAt: -1 });

const Material: Model<IMaterial> =
  mongoose.models.Material || mongoose.model<IMaterial>("Material", materialSchema);

export default Material;
