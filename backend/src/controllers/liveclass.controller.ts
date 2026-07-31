import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { addNotificationJob } from '../jobs/notificationQueue';

export const scheduleClass = async (req: Request, res: Response): Promise<void> => {
  try {
    const teacherId = (req as any).user.id;
    const { title, description, courseId, startTime, endTime } = req.body;

    if (!title || !courseId || !startTime || !endTime) {
      res.status(400).json({ error: 'Title, courseId, startTime, and endTime are required' });
      return;
    }

    const liveClass = await prisma.liveClass.create({
      data: {
        title,
        description,
        courseId,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        teacherId,
        status: 'SCHEDULED',
      },
    });

    // Background Job: Notify enrolled students
    await addNotificationJob('live_class_scheduled', { 
      teacherId, 
      courseId, 
      title, 
      startTime: liveClass.startTime 
    });

    res.status(201).json({ message: 'Live class scheduled successfully', liveClass });
  } catch (error) {
    console.error('Error scheduling live class:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getCalendarEvents = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const role = (req as any).user.role;

    let classes: any[] = [];

    if (role === 'TEACHER') {
      // Teachers see classes they are teaching
      classes = await prisma.liveClass.findMany({
        where: { teacherId: userId },
        orderBy: { startTime: 'asc' },
      });
    } else {
      // Students see classes for courses they are enrolled in
      const enrollments = await prisma.enrollment.findMany({
        where: { userId },
        select: { courseId: true },
      });
      const courseIds = enrollments.map((e) => e.courseId);

      classes = await prisma.liveClass.findMany({
        where: { courseId: { in: courseIds } },
        orderBy: { startTime: 'asc' },
        include: {
          teacher: {
            select: { name: true },
          },
        },
      });
    }

    res.status(200).json(classes);
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateClassStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'LIVE', 'COMPLETED', 'CANCELLED'

    const liveClass = await prisma.liveClass.update({
      where: { id },
      data: { status },
    });

    res.status(200).json({ message: 'Status updated', liveClass });
  } catch (error) {
    console.error('Error updating live class status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
