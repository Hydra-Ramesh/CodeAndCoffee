import { Router } from 'express';
import {
  createCourse,
  getCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
} from '../controllers/course.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/', getCourses);
router.get('/:id', getCourseById);

// Protected routes (Teacher/Admin only)
router.use(authenticate);

router.post('/', authorize('TEACHER', 'ADMIN', 'SUPER_ADMIN'), createCourse);
router.patch('/:id', authorize('TEACHER', 'ADMIN', 'SUPER_ADMIN'), updateCourse);
router.delete('/:id', authorize('TEACHER', 'ADMIN', 'SUPER_ADMIN'), deleteCourse);

export default router;
