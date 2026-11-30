import mongoose, { Model } from "mongoose";

export interface IAssignmentSubmission {
  assignmentId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  studentName: string;
  textContent: string;
  linkUrl: string;
  aiGrade: number | null;
  aiFeedback: string;
  aiGradingStatus: "none" | "grading" | "done" | "error";
  teacherOverride: boolean;
  submittedAt: Date;
}

const submissionSchema = new mongoose.Schema<IAssignmentSubmission>(
  {
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    studentName: { type: String, required: true },
    textContent: { type: String, default: "" },
    linkUrl: { type: String, default: "" },
    aiGrade: { type: Number, default: null, min: 0 },
    aiFeedback: { type: String, default: "" },
    aiGradingStatus: { type: String, enum: ["none", "grading", "done", "error"], default: "none" },
    teacherOverride: { type: Boolean, default: false },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

submissionSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });

const AssignmentSubmission: Model<IAssignmentSubmission> =
  mongoose.models.AssignmentSubmission ||
  mongoose.model<IAssignmentSubmission>("AssignmentSubmission", submissionSchema);

export default AssignmentSubmission;
