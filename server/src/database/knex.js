const knex = require("knex");
const config = require("../../knexfile");

/**
 * The single knex instance for the whole server. Keeping one pool matters on
 * Supabase, where the connection limit is low and easy to exhaust.
 */
const db = knex(config);

module.exports = db;
