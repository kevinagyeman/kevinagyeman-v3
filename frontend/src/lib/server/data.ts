/**
 * Server-only data access, used both by API routes and by pages that are
 * prerendered at build time.
 */
import { prisma } from "./db";
import { serializeInformation, serializeProject } from "./serializers";

export async function getInformation() {
	const info = await prisma.information.findFirst({ orderBy: { id: "asc" } });
	if (!info) {
		throw new Error(
			"No information found in the database. Run `npm run db:import` or create it from the admin dashboard.",
		);
	}
	return serializeInformation(info);
}

export async function getProjects({ includeUnpublished = false } = {}) {
	const projects = await prisma.project.findMany({
		where: includeUnpublished ? undefined : { is_published: true },
		orderBy: { start_date: "desc" },
	});
	return projects.map(serializeProject);
}
