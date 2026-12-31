-- AlterTable
ALTER TABLE "Issues" ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sectionId" INTEGER;

-- AlterTable
ALTER TABLE "Section" ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0;

-- AddForeignKey
ALTER TABLE "Issues" ADD CONSTRAINT "Issues_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE SET NULL ON UPDATE CASCADE;
