import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/*
 * Stores uploaded files (provider proof documents). For now they go to a folder on the
 * server's disk (UPLOAD_DIR, default data/uploads), which is fine for a demo or a single
 * server. On serverless hosting (Vercel) the disk is not kept, so before going live this
 * should move to EU object storage (see ARCHITECTURE.md, "Files"). Only this file changes.
 */

const dir = () => process.env.UPLOAD_DIR ?? path.join(process.cwd(), "data", "uploads");

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const allowedTypes: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/** Saves a file and returns its key. */
export async function saveFile(file: File) {
  const ext = allowedTypes[file.type];
  if (!ext) throw new Error("type");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("size");
  const key = `${randomBytes(16).toString("hex")}.${ext}`;
  await mkdir(/*turbopackIgnore: true*/ dir(), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ `${dir()}/${key}`, Buffer.from(await file.arrayBuffer()));
  return key;
}

export async function loadFile(key: string) {
  if (!/^[a-f0-9]{32}\.(pdf|jpg|png)$/.test(key)) throw new Error("bad key");
  const type = Object.entries(allowedTypes).find(([, e]) => key.endsWith(`.${e}`))![0];
  // Uploads are data, not code: keep them out of the build trace.
  return { body: await readFile(/*turbopackIgnore: true*/ `${dir()}/${key}`), type };
}
