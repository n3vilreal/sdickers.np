const knex = require("../database/knex");

/**
 * A cart line is (item_type, item_id, variant_id). variant_id is only set for
 * sized goods (posters, clothing); stickers and packs have no variants.
 */
const TYPE_TABLES = {
  sticker: "products",
  pack: "packs",
  poster: "posters",
  clothing: "clothing",
};

const VARIANT_TABLES = {
  poster: "poster_variants",
  clothing: "clothing_variants",
};

const getOrCreateCart = async (userId) => {
  let cart = await knex("carts").where({ user_id: userId }).first();
  if (!cart) {
    const [row] = await knex("carts").insert({ user_id: userId }).returning("id");
    cart = { id: row.id, user_id: userId };
  }
  return cart;
};

const findLine = (cartId, { itemType, itemId, variantId }) =>
  knex("cart_items")
    .where({
      cart_id: cartId,
      item_type: itemType,
      item_id: itemId,
      variant_id: variantId ?? null,
    })
    .first();

const addLine = (cartId, { itemType, itemId, variantId, quantity }) =>
  knex("cart_items")
    .insert({
      cart_id: cartId,
      item_type: itemType,
      item_id: itemId,
      variant_id: variantId ?? null,
      quantity,
    })
    .returning("*");

const updateLine = (cartId, { itemType, itemId, variantId }, quantity) =>
  knex("cart_items")
    .where({
      cart_id: cartId,
      item_type: itemType,
      item_id: itemId,
      variant_id: variantId ?? null,
    })
    .update({ quantity })
    .returning("*");

const removeLine = (cartId, line) => findLine(cartId, line).then((row) => row
  ? knex("cart_items").where({ id: row.id }).del()
  : 0);

const clear = (cartId) => knex("cart_items").where({ cart_id: cartId }).del();

const shapeProduct = (p) => ({
  _id: p.id,
  id: p.id,
  productName: p.product_name,
  productDescription: p.product_description,
  productImage: p.product_image,
  productStockQty: p.product_stock_qty,
  productPrice: Number(p.product_price),
  productStatus: p.product_status,
  productCategory: p.product_category,
});

const shapePack = (p) => ({
  _id: p.id,
  id: p.id,
  packName: p.pack_name,
  packDescription: p.pack_description,
  packImage: p.pack_image,
  packPrice: Number(p.pack_price),
  packStockQty: p.pack_stock_qty,
  packStatus: p.pack_status,
});

const shapePoster = (p, variant) => ({
  _id: p.id,
  id: p.id,
  posterName: p.poster_name,
  posterDescription: p.poster_description,
  posterImage: p.poster_image,
  posterPrice: Number(variant ? variant.price : p.poster_price),
  posterStockQty: variant ? variant.stock_qty : p.poster_stock_qty,
  posterStatus: p.poster_status,
  posterMaterial: p.poster_material,
  posterSize: variant ? variant.size : null,
  variantId: variant ? variant.id : null,
});

const shapeClothing = (c, variant) => ({
  _id: c.id,
  id: c.id,
  clothingName: c.clothing_name,
  clothingDescription: c.clothing_description,
  clothingImage: c.clothing_image,
  clothingPrice: Number(variant ? variant.price : c.clothing_price),
  clothingStockQty: variant ? variant.stock_qty : c.clothing_stock_qty,
  clothingStatus: c.clothing_status,
  clothingCategory: c.clothing_category,
  clothingSize: variant ? variant.size : null,
  clothingColor: variant ? variant.color : null,
  variantId: variant ? variant.id : null,
});

const getCartWithItems = async (userId) => {
  const cart = await knex("carts").where({ user_id: userId }).first();
  if (!cart) return { items: [] };
  const lines = await knex("cart_items")
    .where({ cart_id: cart.id })
    .select("id", "item_type", "item_id", "variant_id", "quantity")
    .orderBy("id", "asc");
  if (!lines.length) return { ...cart, items: [] };

  const byType = (type) => lines.filter((l) => l.item_type === type);
  const idsOf = (rows) => [...new Set(rows.map((r) => r.item_id))];
  const variantIdsOf = (rows) =>
    [...new Set(rows.map((r) => r.variant_id).filter(Boolean))];

  const load = (table, ids) =>
    ids.length ? knex(table).whereIn("id", ids) : Promise.resolve([]);

  const [products, packs, posters, posterVariants, clothing, clothingVariants] =
    await Promise.all([
      load(TYPE_TABLES.sticker, idsOf(byType("sticker"))),
      load(TYPE_TABLES.pack, idsOf(byType("pack"))),
      load(TYPE_TABLES.poster, idsOf(byType("poster"))),
      load(VARIANT_TABLES.poster, variantIdsOf(byType("poster"))),
      load(TYPE_TABLES.clothing, idsOf(byType("clothing"))),
      load(VARIANT_TABLES.clothing, variantIdsOf(byType("clothing"))),
    ]);

  const index = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]));
  const productMap = index(products);
  const packMap = index(packs);
  const posterMap = index(posters);
  const posterVariantMap = index(posterVariants);
  const clothingMap = index(clothing);
  const clothingVariantMap = index(clothingVariants);

  const items = lines.map((line) => {
    const base = {
      id: line.id,
      itemType: line.item_type,
      itemId: line.item_id,
      variantId: line.variant_id,
      quantity: line.quantity,
    };
    if (line.item_type === "sticker") {
      const p = productMap[line.item_id];
      return { ...base, product: p ? shapeProduct(p) : null };
    }
    if (line.item_type === "pack") {
      const p = packMap[line.item_id];
      return { ...base, pack: p ? shapePack(p) : null };
    }
    if (line.item_type === "poster") {
      const p = posterMap[line.item_id];
      const v = line.variant_id ? posterVariantMap[line.variant_id] : null;
      return { ...base, poster: p ? shapePoster(p, v) : null };
    }
    if (line.item_type === "clothing") {
      const c = clothingMap[line.item_id];
      const v = line.variant_id ? clothingVariantMap[line.variant_id] : null;
      return { ...base, clothing: c ? shapeClothing(c, v) : null };
    }
    return base;
  });

  return { ...cart, items };
};

/** Resolves the catalog row (and variant) behind a cart/order line. */
const resolveLine = async (itemType, itemId, variantId) => {
  if (itemType === "sticker") {
    const row = await knex("products").where({ id: itemId }).first();
    return row
      ? { name: row.product_name, image: row.product_image, price: Number(row.product_price), stock: row.product_stock_qty, status: row.product_status }
      : null;
  }
  if (itemType === "pack") {
    const row = await knex("packs").where({ id: itemId }).first();
    return row
      ? { name: row.pack_name, image: row.pack_image, price: Number(row.pack_price), stock: row.pack_stock_qty, status: row.pack_status }
      : null;
  }
  if (itemType === "poster") {
    const row = await knex("posters").where({ id: itemId }).first();
    if (!row) return null;
    const variant = variantId
      ? await knex("poster_variants").where({ id: variantId, poster_id: itemId }).first()
      : null;
    return {
      name: row.poster_name,
      image: row.poster_image,
      price: Number(variant ? variant.price : row.poster_price),
      stock: variant ? variant.stock_qty : row.poster_stock_qty,
      status: row.poster_status,
      variantId: variant ? variant.id : null,
    };
  }
  if (itemType === "clothing") {
    const row = await knex("clothing").where({ id: itemId }).first();
    if (!row) return null;
    const variant = variantId
      ? await knex("clothing_variants").where({ id: variantId, clothing_id: itemId }).first()
      : null;
    return {
      name: row.clothing_name,
      image: row.clothing_image,
      price: Number(variant ? variant.price : row.clothing_price),
      stock: variant ? variant.stock_qty : row.clothing_stock_qty,
      status: row.clothing_status,
      variantId: variant ? variant.id : null,
    };
  }
  return null;
};

module.exports = {
  TYPE_TABLES,
  VARIANT_TABLES,
  getOrCreateCart,
  findLine,
  addLine,
  updateLine,
  removeLine,
  clear,
  getCartWithItems,
  resolveLine,
};
