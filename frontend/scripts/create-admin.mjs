// Create or update an admin user.
// Usage: npm run admin:create -- <username> <password>
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const [username, password] = process.argv.slice(2);
if (!username || !password) {
	console.error("Usage: npm run admin:create -- <username> <password>");
	process.exit(1);
}
if (password.length < 8) {
	console.error("Password must be at least 8 characters.");
	process.exit(1);
}

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash(password, 12);
const user = await prisma.user.upsert({
	where: { username },
	update: { passwordHash },
	create: { username, passwordHash },
});
console.log(`Admin user "${user.username}" saved (id ${user.id}).`);
await prisma.$disconnect();
