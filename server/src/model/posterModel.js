const knex = require("../database/knex");

const createPoster = (data, variants) =>
  knex.transaction(async (trx) => {
    const [poster] = await trx("posters").insert(data).returning("*");
    if (variants && variants.length) {
      await trx("poster_variants").insert(
        variants.map((v) => ({
          poster_id: poster.id,
          size: v.size,
          price: v.price,
          stock_qty: v.stockQty,
        }))
      );
    }
    return poster;
  });

const all = (filter = {}, sort = {}) =>
  knex("posters")
    .where((builder) => {
      if (filter.poster_name) {
        builder.where("poster_name", "~*", filter.poster_name);
      }
      if (filter.poster_material) {
        builder.where("poster_material", filter.poster_material);
      }
      if (filter.poster_status) {
        builder.where("poster_status", filter.poster_status);
      }
      if (filter.poster_price) {
        if (filter.poster_price.$gte !== undefined) {
          builder.where("poster_price", ">=", filter.poster_price.$gte);
        }
        if (filter.poster_price.$lte !== undefined) {
          builder.where("poster_price", "<=", filter.poster_price.$lte);
        }
      }
    })
    .modify((qb) => {
      for (const [column, direction] of Object.entries(sort)) {
        qb.orderBy(column, direction);
      }
    });

const findById = (id) => knex("posters").where({ id }).first();

const findVariants = (posterId) =>
  knex("poster_variants").where({ poster_id: posterId }).orderBy("id", "asc");

const updatePoster = (id, data, variants) =>
  knex.transaction(async (trx) => {
    const [poster] = await trx("posters")
      .where({ id })
      .update({ ...data, updated_at: trx.fn.now() })
      .returning("*");
    if (!poster) return null;
    if (variants) {
      await trx("poster_variants").where({ poster_id: id }).del();
      if (variants.length) {
        await trx("poster_variants").insert(
          variants.map((v) => ({
            poster_id: id,
            size: v.size,
            price: v.price,
            stock_qty: v.stockQty,
          }))
        );
      }
    }
    return poster;
  });

const removePoster = (id) => knex("posters").where({ id }).del();

const findVariantById = (id) => knex("poster_variants").where({ id }).first();

const variantsByIds = (ids) =>
  ids.length ? knex("poster_variants").whereIn("id", ids) : Promise.resolve([]);

const postersByIds = (ids) =>
  ids.length ? knex("posters").whereIn("id", ids) : Promise.resolve([]);

module.exports = {
  createPoster,
  all,
  findById,
  findVariants,
  updatePoster,
  removePoster,
  findVariantById,
  variantsByIds,
  postersByIds,
};
