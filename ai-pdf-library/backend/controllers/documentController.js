import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { pool } from '../utils/db.js';
import { createDocument, listDocumentsByUser, saveChunks } from '../models/documentModel.js';
import { extractPdfText, chunkPages } from '../services/pdfService.js';
import { upsertDocumentChunks } from '../services/embeddingService.js';

export async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'PDF file is required' });
  }

  const { pages, pageCount } = await extractPdfText(req.file.path);
  const title = req.body.title || path.parse(req.file.originalname).name;

  const document = await createDocument({
    userId: req.user.id,
    title,
    filePath: req.file.path,
    originalName: req.file.originalname,
    pageCount
  });

  const rawChunks = chunkPages(pages);
  const chunks = rawChunks.map((chunk) => ({
    ...chunk,
    documentId: document.id,
    userId: req.user.id,
    vectorId: `${document.id}-${chunk.pageNumber}-${chunk.chunkIndex}-${randomUUID()}`
  }));

  await saveChunks(chunks);
  await upsertDocumentChunks(chunks);

  return res.status(201).json({ documentId: document.id, pageCount, chunks: chunks.length });
}

export async function getDocuments(req, res) {
  const docs = await listDocumentsByUser(req.user.id);
  return res.json({ documents: docs });
}

export async function streamDocumentFile(req, res) {
  const { id } = req.params;
  const result = await pool.query('SELECT id, file_path FROM documents WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  const doc = result.rows[0];
  if (!doc) {
    return res.status(404).json({ message: 'Document not found' });
  }

  return res.sendFile(path.resolve(doc.file_path));
}
