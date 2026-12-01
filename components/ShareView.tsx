"use client";

import { useEffect, useState } from "react";
import JSZip from "jszip";

type SharedFile = {
  url: string; downloadUrl?: string; pathname: string;
  name: string; size: number; contentType?: string;
};
type Manifest = { id: string; owner: string; createdAt: string; files: SharedFile[] };

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
function safeName(name: string) {
  return name.replace(/[\\/:*?"<>|]/g, "_").replace(/^\.+$/, "file");
}

export default function ShareView({ id }: { id: string }) {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [zipping, setZipping] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    fetch(`/api/shares/${id}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "공유 정보를 불러오지 못했습니다.");
        setManifest(data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const downloadAll = async () => {
    if (!manifest || zipping) return;
    setZipping(true);
    setProgress(0);
    try {
      const zip = new JSZip();
      for (let i = 0; i < manifest.files.length; i++) {
        const file = manifest.files[i];
        const response = await fetch(file.downloadUrl || file.url);
        if (!response.ok) throw new Error(`${file.name} 다운로드에 실패했습니다.`);
        zip.file(safeName(file.name), await response.blob());
        setProgress(Math.round(((i + 1) / manifest.files.length) * 75));
      }
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" }, (metadata) => {
        setProgress(75 + Math.round(metadata.percent * 0.25));
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `CRUX-${manifest.id}.zip`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ZIP 생성에 실패했습니다.");
    } finally {
      setZipping(false);
    }
  };

  if (loading) return <main className="share-shell"><div className="center-card"><div className="spinner" /><p>공유 파일을 불러오는 중...</p></div></main>;
  if (error || !manifest) return <main className="share-shell"><div className="center-card"><div className="error-icon">!</div><h2>링크를 열 수 없습니다</h2><p>{error || "공유 링크가 존재하지 않습니다."}</p><a className="outline-button" href="/">홈으로</a></div></main>;

  const totalSize = manifest.files.reduce((sum, file) => sum + file.size, 0);
  return (
    <main className="share-shell">
      <header className="topbar"><a className="brand" href="/"><span className="brand-mark">V</span><span>CRUX</span></a><a href="/" className="small-button">파일 공유 만들기</a></header>
      <section className="share-content">
        <div className="share-folder-card">
          <div className="folder-icon">📁</div>
          <div className="folder-meta"><h1>공유 파일</h1><p>업로더 · {manifest.owner}</p><div className="folder-tags"><span>🌐 공개 링크</span><span>▤ {manifest.files.length}개 항목</span><span>↓ {formatSize(totalSize)}</span></div></div>
          <span className="share-badge">SHARED</span>
        </div>
        <div className="share-toolbar">
          <div><strong>파일 목록</strong><span>{manifest.files.length}개 파일</span></div>
          <button className="primary-button zip-button" onClick={downloadAll} disabled={zipping}>
            {zipping ? `ZIP 생성 중 ${progress}%` : <>↓ 전체 다운로드 (.ZIP)</>}
          </button>
        </div>
        {zipping && <div className="progress-track"><div style={{ width: `${progress}%` }} /></div>}
        <div className="shared-files">
          {manifest.files.map((file, index) => (
            <div className="shared-file" key={`${file.pathname}-${index}`}>
              <div className="file-icon">▤</div>
              <div className="file-info"><strong>{file.name}</strong><span>{formatSize(file.size)} · {file.contentType || "파일"}</span></div>
              <a className="download-button" href={file.downloadUrl || file.url} download={file.name}>↓ <span>다운로드</span></a>
            </div>
          ))}
        </div>
        <p className="share-footnote">이 링크를 가진 사람은 파일을 다운로드할 수 있습니다.</p>
      </section>
      <footer><span>CRUX © 2026</span><span>Made for simple sharing</span></footer>
    </main>
  );
}
