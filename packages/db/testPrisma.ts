import { prisma } from "./src/client";

async function main() {
  try {
    const result = await prisma.$queryRaw`SELECT NOW()`;

    console.log("PRISMA CONNECTED:", result);

    const issues = await prisma.issues.findMany();
    console.log("ISSUES:", issues);
  } catch (error) {
    console.error("ERROR:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();