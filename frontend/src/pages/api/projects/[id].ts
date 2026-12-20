import type { APIContext, APIRoute } from "astro";
import { json, requireUser } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import {
	deleteStoredFileByUrl,
	storeUpload,
	UploadError,
} from "@/lib/server/files";
import { formatZodError, isFile, readBody } from "@/lib/server/forms";
import { pickSent, projectInput } from "@/lib/server/schemas";
import { serializeProject } from "@/lib/server/serializers";

export const prerender = false;

const NOT_FOUND = { detail: "No Project matches the given query." };

function parseId(context: APIContext) {
	const id = Number(context.params.id);
	return Number.isInteger(id) && id > 0 ? id : null;
}

export const GET: APIRoute = async (context) => {
	const id = parseId(context);
	if (!id) return json(NOT_FOUND, 404);
	const project = await prisma.project.findUnique({ where: { id } });
	if (!project) return json(NOT_FOUND, 404);
	return json(serializeProject(project), 200, { "Cache-Control": "no-store" });
};

export const PUT: APIRoute = async (context) => {
	const user = await requireUser(context);
	if (user instanceof Response) return user;

	const id = parseId(context);
	const existing = id
		? await prisma.project.findUnique({ where: { id } })
		: null;
	if (!existing) return json(NOT_FOUND, 404);

	const body = await readBody(context.request);
	const parsed = pickSent(projectInput, body).safeParse(body);
	if (!parsed.success) return json(formatZodError(parsed.error), 400);

	try {
		const data: Record<string, unknown> = { ...parsed.data };
		if (isFile(body.image)) {
			data.image = await storeUpload(body.image, "image");
		}
		const project = await prisma.project.update({
			where: { id: existing.id },
			data,
		});
		if (data.image) await deleteStoredFileByUrl(existing.image);
		return json(serializeProject(project));
	} catch (e) {
		if (e instanceof UploadError) return json({ image: [e.message] }, 400);
		throw e;
	}
};

export const DELETE: APIRoute = async (context) => {
	const user = await requireUser(context);
	if (user instanceof Response) return user;

	const id = parseId(context);
	const existing = id
		? await prisma.project.findUnique({ where: { id } })
		: null;
	if (!existing) return json(NOT_FOUND, 404);

	await prisma.project.delete({ where: { id: existing.id } });
	await deleteStoredFileByUrl(existing.image);
	return new Response(null, { status: 204 });
};
