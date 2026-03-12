import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { chat } from '../controllers/chatController.js';

const router = Router();

router.post('/chat', requireAuth, chat);

export default router;
