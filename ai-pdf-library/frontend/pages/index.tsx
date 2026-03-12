import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto mt-24 max-w-2xl rounded bg-white p-8 text-center shadow">
      <h1 className="mb-3 text-3xl font-bold">AI PDF Library</h1>
      <p className="mb-6 text-slate-600">Upload PDFs, read online, and ask AI questions grounded in your document.</p>
      <div className="flex justify-center gap-3">
        <Link className="rounded bg-blue-600 px-4 py-2 text-white" href="/login">Login</Link>
        <Link className="rounded bg-emerald-600 px-4 py-2 text-white" href="/signup">Sign up</Link>
      </div>
    </main>
  );
}
