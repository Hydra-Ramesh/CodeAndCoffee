import { Router } from 'express';
import { getUsers, updateUserRole } from '../controllers/user.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

// Protect all user routes
router.use(authenticate);

// Admin / SuperAdmin can manage users
router.get('/', authorize('ADMIN', 'SUPER_ADMIN'), getUsers);
router.patch('/:id/role', authorize('ADMIN', 'SUPER_ADMIN'), updateUserRole);

export default router;
