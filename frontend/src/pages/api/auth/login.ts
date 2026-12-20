import type { APIRoute } from "astro";
import bcrypt from "bcryptjs";
import { createSession, json } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";
import { readBody } from "@/lib/server/forms";

export const prerender = false;

// Used to keep timing similar when the username doesn't exist.
const DUMMY_HASH =
	"$2b$12$ACNeuIZekkISmkv84qKYien11Nukb5NjPISlsHYpDJCFv8pOfhnb.";

export const POST: APIRoute = async ({ request, cookies }) => {
	const body = await readBody(request);
	const username =
		typeof body.username === "string" ? body.username.trim() : "";
	const password = typeof body.password === "string" ? body.password : "";

	if (!username || !password) {
		return json({ detail: "Username and password are required." }, 400);
	}

	const user = await prisma.user.findUnique({ where: { username } });
	const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

	if (!user || !ok) {
		return json({ detail: "Unable to log in with provided credentials." }, 400);
	}

	await createSession(cookies, { pk: user.id, username: user.username });
	return json({ user: { pk: user.id, username: user.username } });
};
