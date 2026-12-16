import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { InputError } from "./project-input.ts";

const directory = join(process.cwd(), ".private-uploads");
const fileKey = /^[a-f0-9-]{36}\.webp$/;
export const maxImageBytes = 5 * 1024 * 1024;
export const maxProjectImages = 20;

export async function prepareImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size) throw new InputError("Selecione uma foto.");
  if (file.size > maxImageBytes) throw new InputError("A foto deve ter até 5 MB.");

  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 24_000_000,
      failOn: "warning",
    });
    const { format, pages } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format) || (pages ?? 1) > 1) {
      throw new Error("Formato inválido");
    }
    return await image.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 }).toBuffer();
  } catch {
    throw new InputError("Envie uma foto JPEG, PNG ou WebP válida, sem animação e com até 24 megapixels.");
  }
}

function thumbnailPath(key: string) {
  return join(directory, "thumb-" + key);
}

export async function storeImage(image: Buffer) {
  const key = `${randomUUID()}.webp`;
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(join(directory, key), image, { flag: "wx", mode: 0o600 });
  try {
    const thumbnail = await sharp(image)
      .resize({ width: 800, height: 800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 }).toBuffer();
    await writeFile(thumbnailPath(key), thumbnail, { flag: "wx", mode: 0o600 });
    return key;
  } catch (error) {
    await removeStoredImage(key);
    throw error;
  }
}

export async function removeStoredImage(key: string) {
  if (!fileKey.test(key)) return;
  await Promise.all([join(directory, key), thumbnailPath(key)].map(async (path) => {
    try {
      await unlink(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("Falha ao excluir mídia");
    }
  }));
}

export async function serveStoredImage(key: string | undefined, thumbnail = false) {
  if (key && fileKey.test(key)) {
    try {
      const original = join(directory, key);
      const bytes = thumbnail ? await readFile(thumbnailPath(key)).catch((error) => {
        // Projetos antigos podem ter apenas o arquivo original.
        if (error.code === "ENOENT") return readFile(original);
        throw error;
      }) : await readFile(original);
      return new Response(bytes, { headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      } });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
}
