import type { APIRoute } from "astro";
import { json, requireUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import {
	deleteStoredFileByUrl,
	storeUpload,
	UploadError,
} from "@/lib/server/files";
import { formatZodError, isFile, readBody } from "@/lib/server/forms";
import { informationInput, pickSent } from "@/lib/server/schemas";
import { serializeInformation } from "@/lib/server/serializers";

export const prerender = false;

const NOT_FOUND = { detail: "No Information matches the given query." };

export const GET: APIRoute = async () => {
	const info = await prisma.information.findFirst({ orderBy: { id: "asc" } });
	if (!info) return json(NOT_FOUND, 404);
	return json(serializeInformation(info), 200, {
		"Cache-Control": "no-store",
	});
};

export const PUT: APIRoute = async (context) => {
	const user = await requireUser(context);
	if (user instanceof Response) return user;

	const existing = await prisma.information.findFirst({
		orderBy: { id: "asc" },
	});

	const body = await readBody(context.request);
	// Creating the first row requires the full schema; updates are partial.
	const schema = existing ? pickSent(informationInput, body) : informationInput;
	const parsed = schema.safeParse(body);
	if (!parsed.success) return json(formatZodError(parsed.error), 400);

	const data: Record<string, unknown> = { ...parsed.data };
	try {
		if (isFile(body.image)) data.image = await storeUpload(body.image, "image");
	} catch (e) {
		if (e instanceof UploadError) return json({ image: [e.message] }, 400);
		throw e;
	}
	try {
		if (isFile(body.resume))
			data.resume = await storeUpload(body.resume, "file");
	} catch (e) {
		if (e instanceof UploadError) return json({ resume: [e.message] }, 400);
		throw e;
	}

	if (!existing) {
		const created = await prisma.information.create({
			data: data as Parameters<typeof prisma.information.create>[0]["data"],
		});
		return json(serializeInformation(created));
	}

	const updated = await prisma.information.update({
		where: { id: existing.id },
		data,
	});
	if (data.image) await deleteStoredFileByUrl(existing.image);
	if (data.resume) await deleteStoredFileByUrl(existing.resume);
	return json(serializeInformation(updated));
};
