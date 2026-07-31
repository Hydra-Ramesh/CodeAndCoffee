import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';

const router = Router();

// Define modular routes here
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
// router.use('/courses', courseRoutes);

export default router;
