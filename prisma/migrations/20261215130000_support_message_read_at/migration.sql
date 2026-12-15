-- WhatsApp-style read ticks on support chat: when the other side opens
-- the ticket, messages get readAt set; null = delivered, not read yet.
-- AlterTable
ALTER TABLE "SupportMessage" ADD COLUMN "readAt" TIMESTAMP(3);
