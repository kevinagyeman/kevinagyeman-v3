import type { APIRoute } from "astro";
import { getSessionUser, json, requireUser } from "@/lib/server/auth";
import { getProjects } from "@/lib/server/data";
import { prisma } from "@/lib/server/db";
import { storeUpload, UploadError } from "@/lib/server/files";
import { formatZodError, isFile, readBody } from "@/lib/server/forms";
import { projectInput } from "@/lib/server/schemas";
import { serializeProject } from "@/lib/server/serializers";

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
	const user = await getSessionUser(cookies);
	const projects = await getProjects({ includeUnpublished: !!user });
	return json(projects, 200, { "Cache-Control": "no-store" });
};

export const POST: APIRoute = async (context) => {
	const user = await requireUser(context);
	if (user instanceof Response) return user;

	const body = await readBody(context.request);
	const parsed = projectInput
		.partial({
			is_present_date: true,
			end_date: true,
			description: true,
			short_description: true,
			skills: true,
			links: true,
		})
		.extend({ is_published: projectInput.shape.is_published.default(false) })
		.safeParse(body);
	if (!parsed.success) return json(formatZodError(parsed.error), 400);

	try {
		const image = isFile(body.image)
			? await storeUpload(body.image, "image")
			: "/placeholder.png";
		const project = await prisma.project.create({
			data: { ...parsed.data, image },
		});
		return json(serializeProject(project), 201);
	} catch (e) {
		if (e instanceof UploadError) return json({ image: [e.message] }, 400);
		throw e;
	}
};
