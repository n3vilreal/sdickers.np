require("dotenv").config();

const databaseUrl = process.env.DATABASE_URL;

// Supabase (and most hosted Postgres) requires TLS; a local Postgres usually
// has none, so only turn it on for non-local hosts. Set DATABASE_SSL=false to
// force it off for a remote server that does not offer TLS.
const isLocalHost = !databaseUrl || /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(databaseUrl);
const sslDisabled = String(process.env.DATABASE_SSL || "").toLowerCase() === "false";
const useSsl = Boolean(databaseUrl) && !isLocalHost && !sslDisabled;

module.exports = {
  client: "pg",
  connection: useSsl
    ? { connectionString: databaseUrl, ssl: { rejectUnauthorized: false } }
    : databaseUrl,
  // Supabase's free tier caps connections, and serverless runs create a pool
  // per instance, so keep the pool small and allow it to drain when idle.
  pool: { min: 0, max: Number(process.env.DATABASE_POOL_MAX || 5) },
  migrations: {
    directory: "./migrations",
  },
  seeds: {
    directory: "./seeds",
  },
};
