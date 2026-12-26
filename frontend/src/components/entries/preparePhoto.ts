const maxBytes = 700 * 1024;
const unreadable = "写真を読み込めませんでした。別の写真をお試しください。";

function jpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === "image/jpeg") resolve(blob);
      else reject(new Error(unreadable));
    }, "image/jpeg", quality);
  });
}

function asDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(unreadable));
    reader.readAsDataURL(blob);
  });
}

// 再エンコードした画像だけを送る。元ファイルの位置情報などは持ち越さない。
export async function preparePhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("JPEG、PNG、WebP のいずれかを選んでください。");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("12 MB 以下の写真を選んでください。");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => { throw new Error(unreadable); });
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) throw new Error(unreadable);
    const edge = Math.max(width, height);
    if (edge > 8192 || width * height > 48_000_000) {
      throw new Error("長辺が 8,192 px 以下、4,800 万画素以下の写真を選んでください。");
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error(unreadable);

    for (const target of [1600, 1200, 900]) {
      const scale = Math.min(1, target / edge);
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      // JPEG は透過非対応なので、透明な部分を白くする。
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.86, 0.72, 0.58]) {
        const blob = await jpeg(canvas, quality);
        if (blob.size <= maxBytes) return asDataUrl(blob);
      }
    }
    throw new Error("写真を十分に圧縮できませんでした。小さい写真でお試しください。");
  } finally {
    URL.revokeObjectURL(url);
  }
}
