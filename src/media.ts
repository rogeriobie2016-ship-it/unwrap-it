// Photo and voice. They never go inside the link: they are files the sender shares in the same chat.

export const VOICE_SECONDS = 30;

/** Shrinks the photo and redraws it, which also drops the location data phones store in it. */
export async function shrinkPhoto(file: Blob, max = 1400): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas;
}

export function toFile(canvas: HTMLCanvasElement, name: string, type = 'image/jpeg'): Promise<File> {
  return new Promise((ok, no) =>
    canvas.toBlob((b) => (b ? ok(new File([b], name, { type })) : no(new Error('This picture could not be saved.'))), type, 0.88),
  );
}

export interface Recording {
  stop(): void;
  cancel(): void;
  done: Promise<File | null>;
}

export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export async function recordVoice(onSecond: (s: number) => void): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  // mp4 first: chat apps on every phone can play it
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks: Blob[] = [];
  let keep = true;
  let seconds = 0;
  rec.ondataavailable = (e) => chunks.push(e.data);
  const timer = setInterval(() => {
    onSecond(++seconds);
    if (seconds >= VOICE_SECONDS) stop();
  }, 1000);
  const stop = () => {
    clearInterval(timer);
    if (rec.state !== 'inactive') rec.stop();
  };
  const done = new Promise<File | null>((ok) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const mime = (rec.mimeType || type || 'audio/webm').split(';')[0]!;
      const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
      ok(keep && chunks.length ? new File(chunks, `voice-message.${ext}`, { type: mime }) : null);
    };
  });
  rec.start();
  return {
    stop,
    cancel: () => {
      keep = false;
      stop();
    },
    done,
  };
}

export function canShareFile(file: File): boolean {
  try {
    return !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

/** False when the person closed the share menu. */
export async function share(data: ShareData): Promise<boolean> {
  try {
    await navigator.share(data);
    return true;
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return false;
    throw e;
  }
}

export function download(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}
