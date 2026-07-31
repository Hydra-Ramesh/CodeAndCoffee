import { Request, Response } from 'express';
import Course from '../models/Course';

// Create a new course (Teacher only)
export const createCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const teacherId = (req as any).user.id;
    const { title, description, price, published } = req.body;

    const course = new Course({
      title,
      description,
      price,
      published,
      teacherId,
      modules: [],
    });

    await course.save();
    res.status(201).json(course);
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get all courses (Public/Student)
export const getCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    // Basic filter: only show published courses unless user is a teacher fetching their own
    const filter: any = { published: true };
    const courses = await Course.find(filter).select('-modules.lessons.videoUrl'); // Hide raw video URLs from list
    res.status(200).json(courses);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get course by ID
export const getCourseById = async (req: Request, res: Response): Promise<void> => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      res.status(404).json({ error: 'Course not found' });
      return;
    }
    res.status(200).json(course);
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

import axios from 'axios';

// Update a course (Teacher who owns it or Admin)
export const updateCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const courseId = req.params.id;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found' });
      return;
    }

    if (course.teacherId !== userId && !['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const updatedCourse = await Course.findByIdAndUpdate(courseId, req.body, { new: true });
    
    // Trigger AI Ingestion for any PDFs found in the updated course
    if (updatedCourse && updatedCourse.modules) {
      for (const module of updatedCourse.modules) {
        for (const lesson of module.lessons) {
          // Check lesson assignments for PDFs
          for (const assignment of lesson.assignments) {
            if (assignment.pdfUrl) {
              try {
                // Fire and forget
                axios.post('http://localhost:8000/ingest', {
                  courseId: courseId,
                  lessonId: (lesson as any)._id?.toString() || 'unknown',
                  pdfUrl: assignment.pdfUrl
                }).catch(err => console.error('AI Ingest failed:', err.message));
              } catch (e) {}
            }
          }
        }
      }
    }

    res.status(200).json(updatedCourse);
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete a course
export const deleteCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const courseId = req.params.id;
    const userId = (req as any).user.id;
    const userRole = (req as any).user.role;

    const course = await Course.findById(courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found' });
      return;
    }

    if (course.teacherId !== userId && !['ADMIN', 'SUPER_ADMIN'].includes(userRole)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    await Course.findByIdAndDelete(courseId);
    res.status(200).json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
