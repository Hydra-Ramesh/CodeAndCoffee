import mongoose, { Document, Schema } from 'mongoose';

export interface IAssignment {
  title: string;
  description: string;
  pdfUrl?: string;
  dueDate?: Date;
}

export interface ILesson {
  title: string;
  description: string;
  videoUrl?: string;
  content?: string;
  assignments: IAssignment[];
}

export interface IModule {
  title: string;
  description: string;
  lessons: ILesson[];
}

export interface ICourse extends Document {
  title: string;
  description: string;
  thumbnailUrl?: string;
  teacherId: string; // References Prisma Postgres User ID
  price: number;
  published: boolean;
  modules: IModule[];
  createdAt: Date;
  updatedAt: Date;
}

const AssignmentSchema = new Schema<IAssignment>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  pdfUrl: { type: String },
  dueDate: { type: Date },
});

const LessonSchema = new Schema<ILesson>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  videoUrl: { type: String },
  content: { type: String },
  assignments: [AssignmentSchema],
});

const ModuleSchema = new Schema<IModule>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  lessons: [LessonSchema],
});

const CourseSchema = new Schema<ICourse>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    thumbnailUrl: { type: String },
    teacherId: { type: String, required: true, index: true },
    price: { type: Number, default: 0 },
    published: { type: Boolean, default: false },
    modules: [ModuleSchema],
  },
  { timestamps: true }
);

export default mongoose.model<ICourse>('Course', CourseSchema);
