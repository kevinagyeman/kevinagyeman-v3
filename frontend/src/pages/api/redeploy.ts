import type { APIRoute } from "astro";
import { VERCEL_WEBHOOK_URL } from "astro:env/server";
import { json, requireUser } from "@/lib/server/auth";

export const prerender = false;

export const POST: APIRoute = async (context) => {
	const user = await requireUser(context);
	if (user instanceof Response) return user;

	if (!VERCEL_WEBHOOK_URL) {
		return json({ detail: "Webhook URL not configured" }, 500);
	}

	try {
		const res = await fetch(VERCEL_WEBHOOK_URL, {
			method: "POST",
			signal: AbortSignal.timeout(10_000),
		});
		if (!res.ok) {
			return json(
				{ detail: `Failed to trigger redeploy: ${await res.text()}` },
				500,
			);
		}
		return json({ detail: "Redeploy triggered successfully" });
	} catch (e) {
		if (e instanceof Error && e.name === "TimeoutError") {
			return json({ detail: "Request timed out" }, 504);
		}
		return json({ detail: `Request failed: ${String(e)}` }, 500);
	}
};
