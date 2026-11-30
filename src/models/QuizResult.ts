import mongoose, { Model } from "mongoose";

export interface IQuizResult {
  courseId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  studentName: string;
  topic: string;
  questions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  answers: number[];
  score: number;
  total: number;
  percentage: number;
  createdAt: Date;
}

const quizResultSchema = new mongoose.Schema<IQuizResult>(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    studentName: { type: String, required: true },
    topic: { type: String, default: "" },
    questions: [{
      question: String,
      options: [String],
      correctIndex: Number,
      explanation: String,
    }],
    answers: [Number],
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    percentage: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

quizResultSchema.index({ courseId: 1, studentId: 1 });

const QuizResult: Model<IQuizResult> =
  mongoose.models.QuizResult ||
  mongoose.model<IQuizResult>("QuizResult", quizResultSchema);

export default QuizResult;
