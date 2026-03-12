import { pool } from '../utils/db.js';

export async function createDocument({ userId, title, filePath, originalName, pageCount }) {
  const result = await pool.query(
    `INSERT INTO documents (user_id, title, file_path, original_name, page_count, processing_status)
     VALUES ($1, $2, $3, $4, $5, 'ready')
     RETURNING *`,
    [userId, title, filePath, originalName, pageCount]
  );
  return result.rows[0];
}

export async function listDocumentsByUser(userId) {
  const result = await pool.query(
    'SELECT id, title, original_name, page_count, processing_status, created_at FROM documents WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return result.rows;
}

export async function saveChunks(chunks) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const chunk of chunks) {
      await client.query(
        `INSERT INTO document_chunks (document_id, user_id, page_number, chunk_index, content, token_count)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [chunk.documentId, chunk.userId, chunk.pageNumber, chunk.chunkIndex, chunk.content, chunk.tokenCount]
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
