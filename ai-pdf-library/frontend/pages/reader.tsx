import { useMemo } from 'react';
import { useRouter } from 'next/router';
import PdfViewer from '../components/PdfViewer';
import ChatSidebar from '../components/ChatSidebar';
import { API_URL, getToken } from '../components/api';

export default function ReaderPage() {
  const router = useRouter();
  const { documentId } = router.query;

  const pdfUrl = useMemo(() => {
    if (!documentId) return '';
    const token = getToken();
    return `${API_URL}/documents/${documentId}/file?token=${token}`;
  }, [documentId]);

  return (
    <main className="grid h-screen grid-cols-1 gap-4 p-4 lg:grid-cols-3">
      <section className="lg:col-span-2">
        <PdfViewer url={pdfUrl} />
      </section>
      <aside>
        <ChatSidebar documentId={String(documentId || '')} />
      </aside>
    </main>
  );
}
