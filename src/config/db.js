import pg from "pg";

const { Pool } = pg;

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

const connectionString = process.env.DATABASE_URL || buildConnectionString();

const pool = new Pool({
  connectionString,
  max: Number(process.env.DB_POOL_MAX) || 10,
  idleTimeoutMillis: Number(process.env.DB_IDLE_TIMEOUT_MS) || 30000,
  connectionTimeoutMillis: Number(process.env.DB_CONN_TIMEOUT_MS) || 2000,
});

const query = (text, params) => pool.query(text, params);

const ensureCollectionsTable = async () => {
  await query(
    `CREATE TABLE IF NOT EXISTS user_cards (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
      card_id text NOT NULL,
      card_data jsonb NOT NULL,
      quantity integer NOT NULL DEFAULT 1,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (user_id, card_id)
    )`
  );
  await query(
    "ALTER TABLE user_cards ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1"
  );
  await query(
    `CREATE TABLE IF NOT EXISTS user_wishlist (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
      card_id text NOT NULL,
      card_data jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (user_id, card_id)
    )`
  );
};

const closeDb = () => pool.end();

export { pool, query, closeDb, ensureCollectionsTable };
