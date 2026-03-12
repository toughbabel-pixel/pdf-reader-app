import fs from 'node:fs/promises';
import pdf from 'pdf-parse';

export async function extractPdfText(filePath) {
  const buffer = await fs.readFile(filePath);
  const result = await pdf(buffer);

  // pdf-parse does not always guarantee page-level text, so we heuristically split.
  const pages = result.text
    .split(/\f|\n\s*\n\s*\n/g)
    .map((text, index) => ({ pageNumber: index + 1, text: text.trim() }))
    .filter((page) => page.text.length > 0);

  return {
    fullText: result.text,
    pageCount: result.numpages || pages.length,
    pages
  };
}

export function chunkPages(pages, { chunkSize = 1200, overlap = 200 } = {}) {
  const chunks = [];

  for (const page of pages) {
    const text = page.text;
    let start = 0;
    let chunkIndex = 0;

    while (start < text.length) {
      const end = Math.min(text.length, start + chunkSize);
      const content = text.slice(start, end);
      chunks.push({
        pageNumber: page.pageNumber,
        chunkIndex,
        content,
        tokenCount: Math.ceil(content.length / 4)
      });
      if (end === text.length) {
        break;
      }
      start = Math.max(0, end - overlap);
      chunkIndex += 1;
    }
  }

  return chunks;
}
