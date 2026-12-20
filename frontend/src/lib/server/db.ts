import { PrismaClient } from "@prisma/client";
import { DATABASE_URL } from "astro:env/server";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
	globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: DATABASE_URL });

if (import.meta.env.DEV) globalForPrisma.prisma = prisma;
