import type { APIContext, AstroCookies } from "astro";
import { AUTH_SECRET } from "astro:env/server";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "./db";

export const SESSION_COOKIE = "session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const secret = () => new TextEncoder().encode(AUTH_SECRET);

export interface SessionUser {
	pk: number;
	username: string;
}

export async function createSession(cookies: AstroCookies, user: SessionUser) {
	const token = await new SignJWT({ username: user.username })
		.setProtectedHeader({ alg: "HS256" })
		.setSubject(String(user.pk))
		.setIssuedAt()
		.setExpirationTime(`${SESSION_MAX_AGE}s`)
		.sign(secret());

	cookies.set(SESSION_COOKIE, token, {
		httpOnly: true,
		secure: import.meta.env.PROD,
		sameSite: "lax",
		path: "/",
		maxAge: SESSION_MAX_AGE,
	});
}

export function destroySession(cookies: AstroCookies) {
	cookies.delete(SESSION_COOKIE, { path: "/" });
}

/** Returns the logged-in user, or null. Also checks the user still exists. */
export async function getSessionUser(
	cookies: AstroCookies,
): Promise<SessionUser | null> {
	const token = cookies.get(SESSION_COOKIE)?.value;
	if (!token) return null;
	try {
		const { payload } = await jwtVerify(token, secret(), {
			algorithms: ["HS256"],
		});
		const id = Number(payload.sub);
		if (!Number.isInteger(id)) return null;
		const user = await prisma.user.findUnique({
			where: { id },
			select: { id: true, username: true },
		});
		return user ? { pk: user.id, username: user.username } : null;
	} catch {
		return null;
	}
}

/** Returns the user, or a 401 Response to send back. */
export async function requireUser(
	context: APIContext,
): Promise<SessionUser | Response> {
	const user = await getSessionUser(context.cookies);
	if (!user) {
		return json(
			{ detail: "Authentication credentials were not provided." },
			401,
		);
	}
	return user;
}

export function json(data: unknown, status = 200, headers?: HeadersInit) {
	return new Response(JSON.stringify(data), {
		status,
		headers: { "Content-Type": "application/json", ...headers },
	});
}
