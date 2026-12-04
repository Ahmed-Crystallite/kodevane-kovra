import { PrismaClient } from "@/generated/prisma";

/**
 * Connection settings for Neon:
 * - connect_timeout: a sleeping Neon compute takes a few seconds to wake up,
 *   longer than Prisma's 5s default, which showed up as "Can't reach database server".
 * - pool_timeout: wait longer for a free connection under load instead of failing.
 * - pgbouncer: Neon's "-pooler" host runs PgBouncer in transaction mode.
 * Values already in the URL win.
 */
const withConnectionSettings = (raw: string | undefined) => {
  if (!raw) return raw;
  try {
    const url = new URL(raw);
    const defaults: Record<string, string> = {
      connect_timeout: "20",
      pool_timeout: "20",
    };
    if (url.hostname.includes("-pooler")) defaults.pgbouncer = "true";
    for (const [key, value] of Object.entries(defaults)) {
      if (!url.searchParams.has(key)) url.searchParams.set(key, value);
    }
    return url.toString();
  } catch {
    return raw;
  }
};

const createClient = () =>
  new PrismaClient({
    datasourceUrl: withConnectionSettings(process.env.DATABASE_URL),
  });

const globalForPrisma = global as unknown as {
  prisma: PrismaClient;
};

// One client per process; in dev it survives hot reloads.
const prisma = globalForPrisma.prisma || createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
