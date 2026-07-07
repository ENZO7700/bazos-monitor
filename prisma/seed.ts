import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const db = new PrismaClient({ adapter });

const defaultWatches = [
  {
    name: "Mobilné telefóny",
    category: "mo",
    keywords: ["iphone 17", "iphone 17pro", "iphone 17 air"],
  },
  {
    name: "Hodinky",
    category: "os",
    keywords: ["luxusne hodinky"],
  },
];

async function main() {
  for (const watch of defaultWatches) {
    const existing = await db.watch.findFirst({
      where: { name: watch.name, category: watch.category },
    });

    if (existing) {
      await db.watch.update({
        where: { id: existing.id },
        data: { keywords: watch.keywords, isActive: true },
      });
      console.log(`Updated watch: ${watch.name}`);
    } else {
      await db.watch.create({ data: watch });
      console.log(`Created watch: ${watch.name}`);
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
