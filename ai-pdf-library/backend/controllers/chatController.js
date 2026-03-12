import { answerWithRag } from '../services/chatService.js';

export async function chat(req, res) {
  const { documentId, question } = req.body;
  if (!documentId || !question) {
    return res.status(400).json({ message: 'documentId and question are required' });
  }

  const result = await answerWithRag({
    userId: req.user.id,
    documentId,
    question
  });

  return res.json(result);
}
