import { Router } from 'express';
import { register, login, refresh } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);

// Example protected route to fetch current user
router.get('/me', authenticate, (req, res) => {
  res.json({ user: (req as any).user });
});

export default router;
