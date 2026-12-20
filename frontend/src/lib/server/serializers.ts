import type { Information, Project } from "@prisma/client";

const toDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export function serializeProject(p: Project) {
	return {
		...p,
		start_date: toDate(p.start_date) as string,
		end_date: toDate(p.end_date),
	};
}

export function serializeInformation(i: Information) {
	return { ...i };
}

export type ApiProject = ReturnType<typeof serializeProject>;
export type ApiInformation = ReturnType<typeof serializeInformation>;
