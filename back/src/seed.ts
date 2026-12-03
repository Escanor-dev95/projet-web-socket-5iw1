import bcrypt from "bcryptjs";
import { prisma } from "./db";

const users = [
  { username: "admin", email: "admin@test.fr", password: "admin123", role: "ADMIN" as const },
  { username: "alice", email: "alice@test.fr", password: "user123", role: "USER" as const },
  { username: "bob", email: "bob@test.fr", password: "user123", role: "USER" as const },
];

const lots = [
  { title: "Montre ancienne", startingPrice: 10000, durationSec: 300 },
  { title: "Tableau de paysage", startingPrice: 25000, durationSec: 900 },
  { title: "Vase en porcelaine", startingPrice: 5000, durationSec: 3600 },
];

await prisma.lot.deleteMany();
await prisma.news.deleteMany();
await prisma.notification.deleteMany();

for (const { username, email, password, role } of users) {
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { username },
    update: { email, passwordHash, role },
    create: { username, email, passwordHash, role },
  });
}

const admin = await prisma.user.findUniqueOrThrow({ where: { username: "admin" } });

for (const lot of lots) {
  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + lot.durationSec * 1000);
  await prisma.lot.create({
    data: {
      ...lot,
      currentPrice: lot.startingPrice,
      status: "OPEN",
      startsAt,
      endsAt,
      createdById: admin.id,
    },
  });
}

await prisma.news.create({
  data: {
    title: "Bienvenue",
    content: "Les premières ventes sont ouvertes.",
    authorId: admin.id,
  },
});

await prisma.$disconnect();
console.log("Fixtures chargées");
