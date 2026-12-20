/** Helpers for the free-text fields edited in the admin. */

/** "React;Next js; AI, LLM" → ["React", "Next js", "AI", "LLM"] */
export function parseList(value: string | null | undefined): string[] {
	return (value ?? "")
		.split(/[;,]/)
		.map((s) => s.trim())
		.filter(Boolean);
}

/**
 * Links are stored as "Label;url;Label;url". Some projects store bare URLs
 * ("https://a;https://b"), so a URL without a label gets its hostname.
 */
export function parseLinks(
	value: string | null | undefined,
): { label: string; url: string }[] {
	const parts = (value ?? "")
		.split(";")
		.map((s) => s.trim())
		.filter(Boolean);
	const out: { label: string; url: string }[] = [];
	for (let i = 0; i < parts.length; i++) {
		const part = parts[i];
		if (/^https?:\/\//i.test(part)) {
			out.push({ label: labelFor(part), url: part });
		} else if (parts[i + 1] && /^https?:\/\//i.test(parts[i + 1])) {
			out.push({ label: part, url: parts[i + 1] });
			i++;
		}
	}
	return out;
}

function labelFor(url: string) {
	try {
		const host = new URL(url).hostname.replace(/^www\./, "");
		if (host === "github.com") return "GitHub";
		if (host.endsWith("npmjs.com")) return "npm";
		return host;
	} catch {
		return url;
	}
}

/** Projects about AI/LLMs, judged from their stack field. */
export const isAiProject = (skills: string | null | undefined) =>
	parseList(skills).some((s) =>
		/^(ai|llms?|fine-tuning|gemini|open ai)$/i.test(s),
	);
