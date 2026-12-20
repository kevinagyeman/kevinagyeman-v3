import { z } from "zod";
import { boolField, dateField, nullableDate, nullableText } from "./forms";

export const projectInput = z.object({
	is_published: boolField,
	is_present_date: boolField.nullable(),
	start_date: dateField,
	end_date: nullableDate,
	title: z.string().trim().min(1).max(255),
	description: nullableText(),
	short_description: nullableText(255),
	skills: nullableText(),
	links: nullableText(),
});

export const informationInput = z.object({
	first_name: z.string().trim().min(1).max(255),
	last_name: nullableText(255),
	role: nullableText(255),
	main_link: nullableText(255),
	email: z.preprocess(
		(v) => (v === "" || v === "null" ? null : v),
		z.string().email().nullable(),
	),
	summary: nullableText(255),
	about: nullableText(),
	skills: nullableText(),
	links: nullableText(),
	location: nullableText(255),
});

/** Keeps only the keys that were actually sent (so PUT doesn't wipe fields). */
export function pickSent<T extends z.ZodRawShape>(
	schema: z.ZodObject<T>,
	body: Record<string, unknown>,
) {
	const unsent = Object.fromEntries(
		Object.keys(schema.shape)
			.filter((k) => !(k in body))
			.map((k) => [k, true]),
	);
	// biome-ignore lint/suspicious/noExplicitAny: dynamic key mask
	return schema.omit(unsent as any).partial();
}
