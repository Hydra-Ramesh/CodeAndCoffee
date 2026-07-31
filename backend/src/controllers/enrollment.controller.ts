import { Request, Response } from 'express';
import prisma from '../config/prisma';
import Course from '../models/Course';
import { addNotificationJob } from '../jobs/notificationQueue';

export const enrollInCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { courseId } = req.body;

    if (!courseId) {
      res.status(400).json({ error: 'Course ID is required' });
      return;
    }

    // Verify course exists in Mongo
    const course = await Course.findById(courseId);
    if (!course || !course.published) {
      res.status(404).json({ error: 'Course not found or not published' });
      return;
    }

    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });

    if (existingEnrollment) {
      res.status(400).json({ error: 'Already enrolled in this course' });
      return;
    }

    const enrollment = await prisma.enrollment.create({
      data: {
        userId,
        courseId,
      },
    });

    // Background Job: Send Welcome Email
    await addNotificationJob('enrollment', { userId, courseId });

    res.status(201).json({ message: 'Enrolled successfully', enrollment });
  } catch (error) {
    console.error('Error enrolling in course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMyEnrollments = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;

    const enrollments = await prisma.enrollment.findMany({
      where: { userId },
    });

    // We can enrich this with MongoDB course details if we want, or do it on the frontend.
    // For simplicity, we'll fetch basic details from Mongo here.
    const courseIds = enrollments.map((e) => e.courseId);
    const courses = await Course.find({ _id: { $in: courseIds } }).select('title description thumbnailUrl');

    res.status(200).json(courses);
  } catch (error) {
    console.error('Error fetching enrollments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const markProgress = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { courseId, lessonId, completed } = req.body;

    if (!courseId || !lessonId) {
      res.status(400).json({ error: 'Course ID and Lesson ID are required' });
      return;
    }

    const progress = await prisma.progress.upsert({
      where: {
        userId_courseId_lessonId: {
          userId,
          courseId,
          lessonId,
        },
      },
      update: {
        completed: completed ?? true,
        lastAccessedAt: new Date(),
      },
      create: {
        userId,
        courseId,
        lessonId,
        completed: completed ?? true,
      },
    });

    res.status(200).json({ message: 'Progress updated', progress });
  } catch (error) {
    console.error('Error updating progress:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMyProgress = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { courseId } = req.params;

    const progressList = await prisma.progress.findMany({
      where: {
        userId,
        courseId,
      },
    });

    res.status(200).json(progressList);
  } catch (error) {
    console.error('Error fetching progress:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
