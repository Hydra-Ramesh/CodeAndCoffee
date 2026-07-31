import { Router } from 'express';
import {
  enrollInCourse,
  getMyEnrollments,
  markProgress,
  getMyProgress,
} from '../controllers/enrollment.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

// All enrollment and progress routes require authentication
router.use(authenticate);

router.post('/', enrollInCourse);
router.get('/me', getMyEnrollments);

router.post('/progress', markProgress);
router.get('/progress/:courseId', getMyProgress);

export default router;
