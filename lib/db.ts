import { PrismaClient } from '@prisma/client';

/**
 * One shared Prisma client for the whole app (serverless functions and next dev reuse it instead of opening a new
 * connection pool per module). DATABASE_URL must be a pooled Postgres connection string; DIRECT_URL is only used
 * by the Prisma CLI for migrations. Nothing connects until the first query, so building without a database works.
 */
const globalForPrisma = globalThis as unknown as { __mitPrisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.__mitPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.__mitPrisma = prisma;
