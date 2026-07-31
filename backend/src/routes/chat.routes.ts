import { Router } from 'express';
import { chatWithTutor } from '../controllers/chat.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', chatWithTutor);

export default router;
