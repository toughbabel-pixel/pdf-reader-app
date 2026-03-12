import { FormEvent, useState } from 'react';
import { apiRequest } from './api';

type ChatItem = {
  role: 'user' | 'assistant';
  content: string;
  references?: { page: number; excerpt: string }[];
};

export default function ChatSidebar({ documentId }: { documentId: string }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(false);

  async function ask(event: FormEvent) {
    event.preventDefault();
    if (!question.trim() || !documentId) return;

    const q = question.trim();
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', content: q }]);
    setLoading(true);

    try {
      const result = await apiRequest('/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId, question: q })
      });

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: result.answer, references: result.references }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[80vh] flex-col rounded bg-white p-3 shadow">
      <h3 className="mb-2 font-semibold">Ask about this PDF</h3>
      <div className="mb-2 flex-1 space-y-3 overflow-y-auto">
        {messages.map((msg, idx) => (
          <div key={idx} className={msg.role === 'user' ? 'text-right' : ''}>
            <p className="rounded bg-slate-100 p-2 text-sm">{msg.content}</p>
            {msg.references?.length ? (
              <ul className="mt-1 text-xs text-slate-600">
                {msg.references.slice(0, 3).map((ref, i) => (
                  <li key={i}>p.{ref.page}: {ref.excerpt}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>
      <form onSubmit={ask} className="flex gap-2">
        <input
          className="flex-1 rounded border p-2 text-sm"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question..."
        />
        <button className="rounded bg-emerald-600 px-3 py-2 text-white" disabled={loading}>
          {loading ? '...' : 'Send'}
        </button>
      </form>
    </div>
  );
}
