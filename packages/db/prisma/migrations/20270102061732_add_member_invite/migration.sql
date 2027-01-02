/*
  Warnings:

  - You are about to drop the `PendingMembership` table. If the table is not empty, all the data it contains will be lost.
  - Changed the type of `role` on the `Membership` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('member', 'admin');

-- CreateEnum
CREATE TYPE "InvitationsStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- DropForeignKey
ALTER TABLE "PendingMembership" DROP CONSTRAINT "PendingMembership_orgId_fkey";

-- AlterTable
ALTER TABLE "Comments" ADD COLUMN     "userId" INTEGER;

-- AlterTable
ALTER TABLE "Membership"
ALTER COLUMN "role" TYPE "Role"
USING "role"::"Role";

-- DropTable
DROP TABLE "PendingMembership";

-- CreateTable
CREATE TABLE "Invitations" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "orgId" INTEGER NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'member',
    "invitedBy" INTEGER NOT NULL,
    "status" "InvitationsStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invitations_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitations" ADD CONSTRAINT "Invitations_invitedBy_fkey" FOREIGN KEY ("invitedBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitations" ADD CONSTRAINT "Invitations_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
