"use client";

import { useRef, useState } from "react";

type Uploaded = {
  url: string; pathname: string; downloadUrl?: string;
  name: string; size: number; contentType?: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export default function Dashboard() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [shareUrl, setShareUrl] = useState("");

  const addFiles = (incoming: FileList | File[]) => {
    const next = Array.from(incoming);
    setFiles((old) => {
      const merged = [...old];
      for (const file of next) {
        if (!merged.some((item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)) merged.push(file);
      }
      return merged.slice(0, 100);
    });
    setShareUrl("");
    setMessage("");
  };

  const createShare = async () => {
    if (!files.length || busy) return;
    setBusy(true);
    setMessage("파일을 업로드하고 있습니다...");
    try {
      const uploaded: Uploaded[] = [];
      for (let i = 0; i < files.length; i++) {
        setMessage(`업로드 중 (${i + 1}/${files.length}) · ${files[i].name}`);
        const form = new FormData();
        form.append("file", files[i]);
        const uploadResponse = await fetch("/api/upload", { method: "POST", body: form });
        const uploadedFile = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploadedFile.error || `${files[i].name} 업로드 실패`);
        uploaded.push(uploadedFile);
      }

      setMessage("공유 링크를 생성하고 있습니다...");
      const response = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: uploaded })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "링크 생성에 실패했습니다.");
      setShareUrl(data.shareUrl);
      setMessage("공유 링크가 생성되었습니다.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setMessage("링크를 클립보드에 복사했습니다.");
  };

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">C</span><span>CRUX</span></div>
        <div className="top-actions"><span className="secure-label">간편 파일 공유</span></div>
      </header>

      <section className="main-content">
        <div className="intro">
          <div className="eyebrow"><span className="live-dot" /> SIMPLE FILE SHARING</div>
          <h1>파일을 올리고,<br /><span>링크 하나로 공유하세요.</span></h1>
          <p>여러 파일을 한 번에 업로드하고 누구나 다운로드할 수 있는 공유 링크를 만드세요.</p>
        </div>

        <section className="upload-card">
            <div className="section-heading">
              <div><h2>파일 업로드</h2><p>최대 100개 · 파일당 최대 50MB</p></div>
              <span className="secure-label">로그인 없이 업로드</span>
            </div>
            <div
              className={`dropzone ${dragging ? "dragging" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}
            >
              <div className="upload-icon">↑</div>
              <h3>파일을 여기에 끌어다 놓으세요</h3>
              <p>또는 아래 버튼을 눌러 파일을 선택하세요.</p>
              <button className="outline-button" onClick={() => inputRef.current?.click()}>＋ 파일 선택</button>
              <input ref={inputRef} type="file" multiple hidden onChange={(event) => { if (event.target.files) addFiles(event.target.files); event.target.value = ""; }} />
            </div>

            <div className="file-list-header">
              <strong>선택한 파일 <span>{files.length}</span></strong>
              {files.length > 0 && <button className="text-button" onClick={() => { setFiles([]); setShareUrl(""); }}>전체 삭제</button>}
            </div>
            {files.length === 0 ? (
              <div className="empty-files">아직 선택한 파일이 없습니다.</div>
            ) : (
              <div className="selected-files">
                {files.map((file, index) => (
                  <div className="selected-file" key={`${file.name}-${file.lastModified}-${index}`}>
                    <div className="file-icon">▤</div>
                    <div className="file-info"><strong>{file.name}</strong><span>{formatSize(file.size)}</span></div>
                    <button className="remove-file" aria-label="파일 제거" onClick={() => setFiles((old) => old.filter((_, i) => i !== index))}>×</button>
                  </div>
                ))}
              </div>
            )}
            <button className="primary-button create-button" disabled={!files.length || busy} onClick={createShare}>
              {busy ? <><span className="button-spinner" /> 처리 중...</> : <>링크 생성 <span>→</span></>}
            </button>
            {message && <p className="status-message">{message}</p>}
            {shareUrl && <div className="share-result">
              <div><span className="success-check">✓</span><strong>공유 링크가 준비되었습니다!</strong></div>
              <div className="share-link-row"><input readOnly value={shareUrl} /><button onClick={copyLink}>복사</button></div>
              <a href={shareUrl} target="_blank" rel="noreferrer" className="open-link">공유 페이지 열기 ↗</a>
            </div>}
        </section>
        <div className="feature-row">
          <div><span>↗</span><strong>간편한 공유</strong><small>링크 하나로 전달</small></div>
          <div><span>⇩</span><strong>한 번에 다운로드</strong><small>ZIP 파일로 일괄 저장</small></div>
          <div><span>☁</span><strong>영구 파일 보관</strong><small>Supabase Storage</small></div>
        </div>
      </section>
      <footer><span>CRUX © 2026</span><span>Made for simple sharing</span></footer>
    </main>
  );
}
