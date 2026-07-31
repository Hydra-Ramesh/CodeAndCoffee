import { Router } from 'express';
import { submitAssignment, getSubmission } from '../controllers/submission.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', submitAssignment);
router.get('/:assignmentId', getSubmission);

export default router;
