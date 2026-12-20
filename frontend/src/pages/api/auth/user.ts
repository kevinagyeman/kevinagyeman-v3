import type { APIRoute } from "astro";
import { json, requireUser } from "@/lib/server/auth";

export const prerender = false;

export const GET: APIRoute = async (context) => {
	const user = await requireUser(context);
	if (user instanceof Response) return user;
	return json(user, 200, { "Cache-Control": "no-store" });
};
