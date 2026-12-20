import type { APIRoute } from "astro";
import { prisma } from "@/lib/server/db";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
	const id = params.id ?? "";
	if (!/^[0-9a-f-]{36}$/i.test(id)) {
		return new Response("Not found", { status: 404 });
	}
	const file = await prisma.storedFile.findUnique({ where: { id } });
	if (!file) return new Response("Not found", { status: 404 });

	return new Response(new Uint8Array(file.data), {
		headers: {
			"Content-Type": file.mimeType,
			"Content-Length": String(file.size),
			"Content-Disposition": `inline; filename="${encodeURIComponent(file.filename)}"`,
			// File ids are never reused, so the content is immutable.
			"Cache-Control": "public, max-age=31536000, immutable",
			"X-Content-Type-Options": "nosniff",
			...(file.mimeType === "image/svg+xml"
				? {
						"Content-Security-Policy":
							"default-src 'none'; style-src 'unsafe-inline'",
					}
				: {}),
		},
	});
};
