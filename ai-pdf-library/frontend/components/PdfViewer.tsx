export default function PdfViewer({ url }: { url: string }) {
  if (!url) {
    return <div className="rounded bg-white p-4 shadow">Select a PDF from dashboard.</div>;
  }

  return (
    <div className="h-[80vh] overflow-hidden rounded bg-white shadow">
      <iframe title="PDF Reader" src={url} className="h-full w-full" />
    </div>
  );
}
