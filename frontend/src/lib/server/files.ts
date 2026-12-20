import { prisma } from "./db";

export const FILE_URL_PREFIX = "/api/files/";
export const MAX_UPLOAD_SIZE = 1 * 1024 * 1024; // keep in sync with MAX_FILE_SIZE

const ALLOWED: Record<string, RegExp> = {
	image: /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/,
	file: /^application\/pdf$/,
};

export class UploadError extends Error {}

/** Saves an uploaded file in the DB and returns its public URL. */
export async function storeUpload(
	file: File,
	kind: "image" | "file",
): Promise<string> {
	if (file.size > MAX_UPLOAD_SIZE) {
		throw new UploadError("File size must be less than 1MB");
	}
	if (!ALLOWED[kind].test(file.type)) {
		throw new UploadError(`Unsupported file type: ${file.type || "unknown"}`);
	}
	const stored = await prisma.storedFile.create({
		data: {
			filename: file.name.slice(0, 255),
			mimeType: file.type,
			size: file.size,
			data: Buffer.from(await file.arrayBuffer()),
		},
		select: { id: true },
	});
	return `${FILE_URL_PREFIX}${stored.id}`;
}

/** Deletes a stored file if the URL points to one (ignores external URLs). */
export async function deleteStoredFileByUrl(url: string | null | undefined) {
	if (!url?.startsWith(FILE_URL_PREFIX)) return;
	const id = url.slice(FILE_URL_PREFIX.length);
	await prisma.storedFile.deleteMany({ where: { id } });
}
