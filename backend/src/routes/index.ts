import { Router } from 'express';
import authRoutes from './auth.routes';

const router = Router();

// Define modular routes here
router.use('/auth', authRoutes);
// router.use('/courses', courseRoutes);

export default router;
