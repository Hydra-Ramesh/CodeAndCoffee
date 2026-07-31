import { Router } from 'express';
import {
  scheduleClass,
  getCalendarEvents,
  updateClassStatus,
} from '../controllers/liveclass.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/calendar', getCalendarEvents);

// Only Teachers and Admins can schedule or update status
router.post('/', authorize('TEACHER', 'ADMIN', 'SUPER_ADMIN'), scheduleClass);
router.patch('/:id/status', authorize('TEACHER', 'ADMIN', 'SUPER_ADMIN'), updateClassStatus);

export default router;
