const knex = require("../database/knex");

const createClothing = (data, variants) =>
  knex.transaction(async (trx) => {
    const [item] = await trx("clothing").insert(data).returning("*");
    if (variants && variants.length) {
      await trx("clothing_variants").insert(
        variants.map((v) => ({
          clothing_id: item.id,
          size: v.size,
          color: v.color,
          price: v.price,
          stock_qty: v.stockQty,
        }))
      );
    }
    return item;
  });

const all = (filter = {}, sort = {}) =>
  knex("clothing")
    .where((builder) => {
      if (filter.clothing_name) {
        builder.where("clothing_name", "~*", filter.clothing_name);
      }
      if (filter.clothing_category) {
        builder.where("clothing_category", filter.clothing_category);
      }
      if (filter.clothing_status) {
        builder.where("clothing_status", filter.clothing_status);
      }
      if (filter.clothing_price) {
        if (filter.clothing_price.$gte !== undefined) {
          builder.where("clothing_price", ">=", filter.clothing_price.$gte);
        }
        if (filter.clothing_price.$lte !== undefined) {
          builder.where("clothing_price", "<=", filter.clothing_price.$lte);
        }
      }
    })
    .modify((qb) => {
      for (const [column, direction] of Object.entries(sort)) {
        qb.orderBy(column, direction);
      }
    });

const findById = (id) => knex("clothing").where({ id }).first();

const findVariants = (clothingId) =>
  knex("clothing_variants").where({ clothing_id: clothingId }).orderBy("id", "asc");

const updateClothing = (id, data, variants) =>
  knex.transaction(async (trx) => {
    const [item] = await trx("clothing")
      .where({ id })
      .update({ ...data, updated_at: trx.fn.now() })
      .returning("*");
    if (!item) return null;
    if (variants) {
      await trx("clothing_variants").where({ clothing_id: id }).del();
      if (variants.length) {
        await trx("clothing_variants").insert(
          variants.map((v) => ({
            clothing_id: id,
            size: v.size,
            color: v.color,
            price: v.price,
            stock_qty: v.stockQty,
          }))
        );
      }
    }
    return item;
  });

const removeClothing = (id) => knex("clothing").where({ id }).del();

const findVariantById = (id) => knex("clothing_variants").where({ id }).first();

const variantsByIds = (ids) =>
  ids.length ? knex("clothing_variants").whereIn("id", ids) : Promise.resolve([]);

const clothingByIds = (ids) =>
  ids.length ? knex("clothing").whereIn("id", ids) : Promise.resolve([]);

module.exports = {
  createClothing,
  all,
  findById,
  findVariants,
  updateClothing,
  removeClothing,
  findVariantById,
  variantsByIds,
  clothingByIds,
};
