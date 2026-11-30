import mongoose, { Model } from "mongoose";

export interface IEnrollment {
  courseId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  enrolledAt: Date;
}

const enrollmentSchema = new mongoose.Schema<IEnrollment>(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    enrolledAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
  }
);

// Prevent duplicate enrollments
enrollmentSchema.index({ courseId: 1, studentId: 1 }, { unique: true });
// Fast lookups by student
enrollmentSchema.index({ studentId: 1 });

const Enrollment: Model<IEnrollment> =
  mongoose.models.Enrollment || mongoose.model<IEnrollment>("Enrollment", enrollmentSchema);

export default Enrollment;
