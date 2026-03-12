import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getDocuments, streamDocumentFile, uploadDocument } from '../controllers/documentController.js';

const router = Router();
const uploadDir = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      cb(new Error('Only PDF files are allowed'));
      return;
    }
    cb(null, true);
  }
});

router.post('/upload', requireAuth, upload.single('file'), uploadDocument);
router.get('/documents', requireAuth, getDocuments);
router.get('/documents/:id/file', requireAuth, streamDocumentFile);

export default router;
