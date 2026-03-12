import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { extractPdfText, chunkPages } from '../backend/services/pdfService.js';
import { upsertDocumentChunks } from '../backend/services/embeddingService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const input = process.argv[2];
  if (!input) {
    console.error('Usage: node scripts/processPdf.js <path-to-pdf>');
    process.exit(1);
  }

  const absolutePath = path.resolve(__dirname, '..', input);
  const { pages, pageCount } = await extractPdfText(absolutePath);
  const chunks = chunkPages(pages).map((chunk) => ({
    ...chunk,
    userId: 'local-user',
    documentId: 'local-doc',
    vectorId: `local-${chunk.pageNumber}-${chunk.chunkIndex}-${randomUUID()}`
  }));

  await upsertDocumentChunks(chunks);
  console.log(`Processed ${pageCount} pages and indexed ${chunks.length} chunks.`);
}

run();
