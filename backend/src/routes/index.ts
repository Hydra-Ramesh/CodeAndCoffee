import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import courseRoutes from './course.routes';
import enrollmentRoutes from './enrollment.routes';
import liveClassRoutes from './liveclass.routes';
import chatRoutes from './chat.routes';

const router = Router();

// Define modular routes here
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/courses', courseRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/liveclasses', liveClassRoutes);
router.use('/chat', chatRoutes);

export default router;
