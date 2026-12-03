import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";

const IMAGE_MAX = 5 * 1024 * 1024;
const VIDEO_MAX = 20 * 1024 * 1024;

export function detectMedia(buf: Buffer): { ext: string; kind: "image" | "video" } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", kind: "image" };
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { ext: "png", kind: "image" };
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return { ext: "webp", kind: "image" };
  }
  if (buf.length >= 6) {
    const gif = buf.subarray(0, 6).toString("ascii");
    if (gif === "GIF87a" || gif === "GIF89a") return { ext: "gif", kind: "image" };
  }
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") return { ext: "mp4", kind: "video" };
  if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { ext: "webm", kind: "video" };
  }
  return null;
}

export function uploadPathFromUrl(url: string) {
  if (!url.startsWith("/uploads/")) return null;
  const relative = url.replace(/^\/+/, "");
  const full = path.normalize(path.join(process.cwd(), "public", relative));
  const root = path.normalize(path.join(process.cwd(), "public", "uploads") + path.sep);
  if (!full.startsWith(root)) return null;
  return full;
}

export async function removeUpload(url: string | null | undefined) {
  if (!url) return;
  const full = uploadPathFromUrl(url);
  if (!full) return;
  await unlink(full).catch(() => undefined);
}

export function assertFileCount(count: number) {
  if (count > 8) throw new AppError(422, "Too many files", "VALIDATION");
}

export async function assertUploadRate(userId: string) {
  if (!(await rateLimit(`upload:${userId}`, 30, 60 * 60 * 1000))) throw new AppError(429, "Too many uploads", "RATE_LIMITED");
}

export async function saveUpload(file: File, allowVideo: boolean) {
  if (!file || file.size <= 0) throw new AppError(422, "Empty file", "FILE_TYPE");
  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = detectMedia(bytes);
  if (!detected) throw new AppError(422, "Unsupported file type", "FILE_TYPE");
  if (detected.kind === "video" && !allowVideo) throw new AppError(422, "Video is not allowed here", "FILE_TYPE");
  const max = detected.kind === "video" ? VIDEO_MAX : IMAGE_MAX;
  if (bytes.length > max) throw new AppError(422, "File is too large", "FILE_SIZE");
  const now = new Date();
  const folder = path.join(process.cwd(), "public", "uploads", String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, "0"));
  await mkdir(folder, { recursive: true });
  const filename = `${Date.now()}-${randomBytes(6).toString("hex")}.${detected.ext}`;
  await writeFile(path.join(folder, filename), bytes);
  return {
    url: `/uploads/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${filename}`,
    kind: detected.kind,
  };
}
