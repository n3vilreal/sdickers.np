const bcrypt = require("bcryptjs");
const db = require("./knex");
const User = require("../model/userModel");
const { ensureUnifiedSchema } = require("./schemaRepair");

let bootstrapped = false;
let ready = false;
let lastError = null;
let lastAttempt = 0;
let inFlight = null;

const RETRY_MS = Number(process.env.DB_RETRY_MS || 15000);

const target = () => {
  try {
    const url = new URL(process.env.DATABASE_URL || "");
    return `${url.hostname}:${url.port || 5432}${url.pathname}`;
  } catch {
    return "(DATABASE_URL is missing or not a valid URL)";
  }
};

const probe = async () => {
  lastAttempt = Date.now();
  try {
    await db.raw("select 1");
    ready = true;
    lastError = null;
  } catch (error) {
    ready = false;
    lastError = error;
  }
  return ready;
};

const createAdminIfMissing = async () => {
  if (bootstrapped) return;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.error("ADMIN_EMAIL and ADMIN_PASSWORD are required to create the admin account.");
    return;
  }
  try {
    const found = await User.findByEmail(email);
    if (!found.some((u) => u.role === "admin")) {
      await User.create({
        user_email: email,
        user_password: bcrypt.hashSync(password, 10),
        user_phone_number: process.env.ADMIN_PHONE || "",
        user_name: process.env.ADMIN_USERNAME || "Admin",
        role: "admin",
      });
      console.log(`Admin account created for ${email}`);
    }
    bootstrapped = true;
  } catch (error) {
    // The usual cause is that migrations have not been run yet.
    console.error("Could not check or create the admin account.");
    console.error("If this is a fresh database, run: npm run migrate");
    console.error(`  ${error.message}`);
  }
};

/** Called once at boot. Verifies the connection and seeds the admin account. */
exports.connectDatabase = async () => {
  const ok = await probe();
  if (!ok) {
    console.error(`Database connection failed for ${target()}`);
    throw lastError;
  }
  console.log(`Database connected: ${target()}`);
  await ensureUnifiedSchema();
  await createAdminIfMissing();
  return db;
};

/**
 * Cheap gate for request handlers: returns true when the database is usable,
 * re-probing at most once every RETRY_MS so a database that comes back does not
 * require a restart.
 */
exports.ensureDatabase = async () => {
  if (ready) return true;
  if (inFlight) return inFlight;
  if (Date.now() - lastAttempt < RETRY_MS) return false;
  inFlight = probe().finally(() => {
    inFlight = null;
  });
  return inFlight;
};

exports.databaseStatus = () => ({
  ready,
  target: target(),
  error: lastError ? lastError.code || lastError.message : null,
});

exports.db = db;
