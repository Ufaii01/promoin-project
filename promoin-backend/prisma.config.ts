import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrasi memakai DIRECT_URL (session pooler Supabase). Di lokal cukup DATABASE_URL.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: { url: url ?? "" },
});
