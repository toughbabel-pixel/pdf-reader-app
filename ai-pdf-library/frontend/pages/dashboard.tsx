import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import UploadForm from '../components/UploadForm';
import { apiRequest } from '../components/api';

type DocumentItem = {
  id: string;
  title: string;
  page_count: number;
  created_at: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);

  async function load() {
    try {
      const data = await apiRequest('/documents');
      setDocuments(data.documents || []);
    } catch {
      router.push('/login');
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <main className="mx-auto max-w-6xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">AI PDF Library</h1>
        <button className="rounded bg-slate-700 px-3 py-2 text-white" onClick={() => { localStorage.removeItem('token'); router.push('/login'); }}>
          Logout
        </button>
      </div>

      <UploadForm onUploaded={load} />

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        {documents.map((doc) => (
          <button key={doc.id} onClick={() => router.push(`/reader?documentId=${doc.id}`)} className="rounded bg-white p-4 text-left shadow">
            <h3 className="font-semibold">{doc.title}</h3>
            <p className="text-sm text-slate-600">Pages: {doc.page_count}</p>
          </button>
        ))}
      </section>
    </main>
  );
}
