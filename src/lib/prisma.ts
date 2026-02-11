import { PrismaClient } from "@prisma/client";

// Ensure DATABASE_URL has a fallback for production
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:./data/audio.db";
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
