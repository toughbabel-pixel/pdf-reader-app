import OpenAI from 'openai';
import { Pinecone } from '@pinecone-database/pinecone';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

function getIndex() {
  return pinecone.index(process.env.PINECONE_INDEX);
}

export async function generateEmbeddings(texts) {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: texts
  });

  return response.data.map((item) => item.embedding);
}

export async function upsertDocumentChunks(chunks) {
  if (!chunks.length) {
    return;
  }

  const embeddings = await generateEmbeddings(chunks.map((chunk) => chunk.content));
  const vectors = chunks.map((chunk, idx) => ({
    id: chunk.vectorId,
    values: embeddings[idx],
    metadata: {
      user_id: chunk.userId,
      document_id: chunk.documentId,
      page_number: chunk.pageNumber,
      chunk_index: chunk.chunkIndex,
      content: chunk.content
    }
  }));

  const index = getIndex();
  await index.namespace(process.env.PINECONE_NAMESPACE || 'default').upsert(vectors);
}

export async function semanticSearch({ userId, documentId, query, topK = 5 }) {
  const [queryVector] = await generateEmbeddings([query]);
  const index = getIndex();

  const result = await index.namespace(process.env.PINECONE_NAMESPACE || 'default').query({
    vector: queryVector,
    topK,
    includeMetadata: true,
    filter: {
      user_id: { $eq: userId },
      document_id: { $eq: documentId }
    }
  });

  return result.matches || [];
}
