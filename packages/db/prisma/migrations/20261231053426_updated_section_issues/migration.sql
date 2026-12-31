/*
  Warnings:

  - A unique constraint covering the columns `[boardId,title]` on the table `Section` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `updatedAt` to the `Issues` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Issues" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Section" ADD COLUMN     "description" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE INDEX "Issues_boardId_sectionId_position_idx" ON "Issues"("boardId", "sectionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "Section_boardId_title_key" ON "Section"("boardId", "title");
