"use client";

import { useRef, useState } from "react";
import { ImageOff, Maximize2, X } from "lucide-react";
import styles from "./PhotoView.module.css";

const backend = process.env.NEXT_PUBLIC_BACKEND_URL
  ?? process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "")
  ?? "http://localhost:8000";

type PhotoProps = { url?: string | null; alt: string };

export function PhotoView({ url, alt }: PhotoProps) {
  if (!url) return null;
  const preview = url.startsWith("data:image/jpeg;base64,");
  if (!preview && !url.startsWith("/api/")) return null;
  const src = preview ? url : backend.replace(/\/$/, "") + url;

  return <Photo key={src} src={src} alt={alt} />;
}

function Photo({ src, alt }: { src: string; alt: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const credentials = src.startsWith("data:") ? undefined : "use-credentials";

  if (failed) {
    return (
      <span className={styles.unavailable} role="status">
        <ImageOff size={17} aria-hidden /> 写真を表示できません
      </span>
    );
  }

  // 非公開の写真には閲覧者の Cookie が必要なため、画像の最適化サーバーを経由しない。
  return (
    <>
      <button
        className={styles.thumbnail}
        type="button"
        aria-label={`${alt}を拡大`}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img crossOrigin={credentials} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
        <Maximize2 size={23} aria-hidden />
      </button>

      <dialog
        ref={dialog}
        aria-label={alt}
        className={styles.dialog}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          event.stopPropagation();
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <button type="button" aria-label="写真を閉じる" onClick={() => dialog.current?.close()}>
          <X aria-hidden size={22} />
        </button>
        {open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img crossOrigin={credentials} src={src} alt={alt} onError={() => setFailed(true)} />
        )}
      </dialog>
    </>
  );
}
