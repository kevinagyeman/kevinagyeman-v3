// One-off: copy information + published projects from the old Django API
// into the Prisma database. Image/resume URLs are kept as-is (R2 links).
// Usage: npm run db:import -- https://api.example.com
import { PrismaClient } from "@prisma/client";

const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!base) {
	console.error("Usage: npm run db:import -- <old-backend-url>");
	process.exit(1);
}

const get = async (path) => {
	const res = await fetch(`${base}${path}`);
	if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
	return res.json();
};

const prisma = new PrismaClient();
const info = await get("/api/information/");
const projects = await get("/api/projects/");

const toDate = (s) => (s ? new Date(`${s}T00:00:00.000Z`) : null);

await prisma.$transaction(async (tx) => {
	const { id: infoId, ...infoData } = info;
	await tx.information.upsert({
		where: { id: infoId },
		update: infoData,
		create: { id: infoId, ...infoData },
	});

	for (const { id, ...p } of projects) {
		const data = {
			...p,
			start_date: toDate(p.start_date),
			end_date: toDate(p.end_date),
		};
		await tx.project.upsert({
			where: { id },
			update: data,
			create: { id, ...data },
		});
	}
});

console.log(`Imported information + ${projects.length} projects.`);
await prisma.$disconnect();
