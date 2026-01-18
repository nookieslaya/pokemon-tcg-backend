import "dotenv/config";
import { defineConfig } from "prisma/config";

const buildConnectionString = () => {
  const host = process.env.DB_HOST;
  const port = process.env.DB_PORT;
  const database = process.env.DB_NAME;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;

  if (host && port && database && user && password) {
    return `postgresql://${user}:${password}@${host}:${port}/${database}?schema=public`;
  }

  throw new Error("DB_* variables are incomplete");
};

const url = process.env.DATABASE_URL || buildConnectionString();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});
