import OpenAI from 'openai';
import { semanticSearch } from './embeddingService.js';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function answerWithRag({ userId, documentId, question }) {
  const matches = await semanticSearch({ userId, documentId, query: question, topK: 6 });

  const contextBlocks = matches.map((m, index) => {
    const md = m.metadata || {};
    return `[#${index + 1}] (page ${md.page_number})\n${md.content}`;
  });

  const context = contextBlocks.join('\n\n');

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content:
          'You are a document QA assistant. Answer only using the provided context. If unknown, say you cannot find it in the document. Always include page references when possible.'
      },
      {
        role: 'user',
        content: `Question: ${question}\n\nContext:\n${context}`
      }
    ]
  });

  const answer = completion.choices[0]?.message?.content || 'No answer generated.';
  const references = matches.map((m) => ({
    page: m.metadata?.page_number,
    score: m.score,
    excerpt: m.metadata?.content?.slice(0, 220)
  }));

  return { answer, references };
}
