import mongoose, { Model } from "mongoose";

export interface IQuizSession {
  courseId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  title: string;
  questions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  isActive: boolean;
  attempts: {
    studentId: mongoose.Types.ObjectId;
    studentName: string;
    score: number;
    total: number;
    percentage: number;
    answers: number[];
    submittedAt: Date;
  }[];
  createdAt: Date;
}

const quizSessionSchema = new mongoose.Schema<IQuizSession>(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    questions: [{
      question: String,
      options: [String],
      correctIndex: Number,
      explanation: String,
    }],
    isActive: { type: Boolean, default: true },
    attempts: [{
      studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      studentName: String,
      score: Number,
      total: Number,
      percentage: Number,
      answers: [Number],
      submittedAt: { type: Date, default: Date.now },
    }],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

quizSessionSchema.index({ courseId: 1, isActive: 1 });

const QuizSession: Model<IQuizSession> =
  mongoose.models.QuizSession ||
  mongoose.model<IQuizSession>("QuizSession", quizSessionSchema);

export default QuizSession;
