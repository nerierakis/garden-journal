import { useRef, useState } from "react";
import { ImagePlus, RefreshCw, Undo2, X } from "lucide-react";
import { PhotoView } from "./PhotoView";
import { preparePhoto } from "./preparePhoto";
import styles from "./EntryForm.module.css";

type Props = {
  original?: string | null;
  photo?: string | null;
  disabled: boolean;
  processing: boolean;
  onChange: (value: string | null | undefined) => void;
  onProcessing: (value: boolean) => void;
};

export function PhotoField({ original, photo, disabled, processing, onChange, onProcessing }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const preview = photo === undefined ? original : photo;
  const busy = processing || disabled;

  async function choose(files: FileList | null) {
    if (busy || !files?.length) return;
    if (files.length > 1) {
      setError("写真は1枚ずつ選んでください。");
      return;
    }
    setError("");
    onProcessing(true);
    try {
      onChange(await preparePhoto(files[0]));
    } catch (err) {
      setError(err instanceof Error ? err.message : "写真を処理できませんでした。");
    } finally {
      onProcessing(false);
    }
  }

  return (
    <fieldset className={styles.photo} disabled={busy}>
      <legend>写真</legend>
      <div
        className={styles.drop}
        data-dragging={dragging}
        onDragOver={(event) => {
          event.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void choose(event.dataTransfer.files);
        }}
      >
        <input
          type="file"
          id="photo"
          accept="image/jpeg,image/png,image/webp"
          aria-label="写真を選択"
          ref={fileInput}
          hidden
          onChange={(event) => {
            void choose(event.target.files);
            event.target.value = "";
          }}
        />
        {preview ? (
          <PhotoView url={preview} alt="登録する写真" />
        ) : (
          <ImagePlus aria-hidden size={29} strokeWidth={1.5} />
        )}
        <div className={styles.photoTools}>
          <div className={styles.photoActions}>
            <button type="button" className={styles.secondary} onClick={() => fileInput.current?.click()}>
              {preview && <RefreshCw aria-hidden size={15} />}
              {processing ? "写真を処理中…" : preview ? "差し替える" : "写真を選ぶ"}
            </button>
            {preview && (
              <button
                type="button"
                className={styles.remove}
                onClick={() => { setError(""); onChange(original ? null : undefined); }}
              >
                <X aria-hidden size={16} /> 写真を外す
              </button>
            )}
            {original && photo !== undefined && (
              <button
                type="button"
                className={styles.reset}
                onClick={() => { setError(""); onChange(undefined); }}
              >
                <Undo2 aria-hidden size={16} /> 元に戻す
              </button>
            )}
          </div>
          <p className={styles.hint} aria-live="polite">
            {original && photo === null
              ? "更新すると写真が削除されます。"
              : <><span className={styles.dragHint}>ここにドロップもできます。 </span>JPEG・PNG・WebP、12 MB 以下の写真1枚を自動で縮小します。</>}
          </p>
        </div>
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </fieldset>
  );
}
