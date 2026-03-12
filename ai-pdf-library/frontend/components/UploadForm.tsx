import { FormEvent, useState } from 'react';
import { API_URL, getToken } from './api';

export default function UploadForm({ onUploaded }: { onUploaded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);

      const response = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData
      });

      if (!response.ok) throw new Error('Upload failed');
      setTitle('');
      setFile(null);
      onUploaded();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg bg-white p-4 shadow">
      <h2 className="mb-3 text-lg font-semibold">Upload PDF</h2>
      <input
        className="mb-2 w-full rounded border p-2"
        placeholder="Optional title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        type="file"
        accept="application/pdf"
        className="mb-3 w-full"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        required
      />
      <button className="rounded bg-blue-600 px-4 py-2 text-white" disabled={loading}>
        {loading ? 'Uploading...' : 'Upload'}
      </button>
    </form>
  );
}
