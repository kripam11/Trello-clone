import { prisma } from "./client";

async function main() {
  const issues = await prisma.issues.findMany();
  console.log(issues);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());