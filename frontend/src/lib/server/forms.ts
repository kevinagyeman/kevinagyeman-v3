import { z } from "zod";

/** Reads a JSON or multipart body into a plain object (Files kept as File). */
export async function readBody(
	request: Request,
): Promise<Record<string, unknown>> {
	const type = request.headers.get("content-type") ?? "";
	if (type.includes("multipart/form-data")) {
		const form = await request.formData();
		const out: Record<string, unknown> = {};
		for (const [key, value] of form.entries()) out[key] = value;
		return out;
	}
	if (type.includes("application/json")) {
		const data = await request.json();
		return data && typeof data === "object" ? data : {};
	}
	return {};
}

/** Accepts booleans as well as "true"/"false" strings sent via FormData. */
export const boolField = z.preprocess(
	(v) => (v === "true" ? true : v === "false" ? false : v),
	z.boolean(),
);

/** Empty strings / "null" become null. */
export const nullableText = (max?: number) =>
	z.preprocess(
		(v) => (v === "" || v === "null" ? null : v),
		(max ? z.string().max(max) : z.string()).nullable(),
	);

export const dateField = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD format")
	.transform((s) => new Date(`${s}T00:00:00.000Z`));

export const nullableDate = z.preprocess(
	(v) => (v === "" || v === "null" ? null : v),
	dateField.nullable(),
);

/** Formats zod errors like DRF: { field: ["message"] } */
export function formatZodError(error: z.ZodError) {
	const out: Record<string, string[]> = {};
	for (const issue of error.issues) {
		const key = issue.path.join(".") || "non_field_errors";
		out[key] ??= [];
		out[key].push(issue.message);
	}
	return out;
}

export const isFile = (v: unknown): v is File =>
	typeof File !== "undefined" && v instanceof File && v.size > 0;
