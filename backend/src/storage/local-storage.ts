import { mkdir } from "node:fs/promises";
import { resolve, sep } from "node:path";

import { config } from "../config";
import { AppError } from "../utils/app-error";

const uploadsDirectory = resolve(
  config.storageRoot,
  "uploads",
);

const resolveInsideUploads = (
  relativePath: string,
): string => {
  const absolutePath = resolve(
    config.storageRoot,
    relativePath,
  );

  const allowedPrefix = `${uploadsDirectory}${sep}`;

  if (!absolutePath.startsWith(allowedPrefix)) {
    throw new AppError(
      500,
      "UNSAFE_STORAGE_PATH",
      "Storage path escaped the uploads directory",
    );
  }

  return absolutePath;
};

export const initializeLocalStorage =
  async (): Promise<void> => {
    await mkdir(uploadsDirectory, {
      recursive: true,
    });
  };

export const saveUpload = async (
  bytes: Uint8Array,
  extension: ".log" | ".txt",
): Promise<string> => {
  const internalName =
    `${crypto.randomUUID()}${extension}`;

  const relativePath =
    `uploads/${internalName}`;

  const absolutePath =
    resolveInsideUploads(relativePath);

  await Bun.write(absolutePath, bytes);

  return relativePath;
};

export const deleteUpload = async (
  relativePath: string,
): Promise<void> => {
  const absolutePath =
    resolveInsideUploads(relativePath);

  const file = Bun.file(absolutePath);

  if (await file.exists()) {
    await file.delete();
  }
};

export const getUploadAbsolutePath = (
  relativePath: string,
): string =>
  resolveInsideUploads(relativePath);