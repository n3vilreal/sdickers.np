const knex = require("../database/knex");

const TYPE_TABLES = {
  sticker: "products",
  pack: "packs",
};

const getOrCreateCart = async (userId) => {
  let cart = await knex("carts").where({ user_id: userId }).first();

  if (!cart) {
    const [row] = await knex("carts")
      .insert({ user_id: userId })
      .returning("id");

    cart = { id: row.id, user_id: userId };
  }

  return cart;
};

// Find an existing cart item
const findLine = (cartId, { itemType, itemId }) => {
  const column = itemType === "sticker" ? "product_id" : "pack_id";

  return knex("cart_items")
    .where({ card_id: cartId })
    .where(column, itemId)
    .first();
};

// Add item to cart
const addLine = (cartId, { itemType, itemId, quantity }) => {
  const column = itemType === "sticker" ? "product_id" : "pack_id";

  return knex("cart_items")
    .insert({
      card_id: cartId,
      [column]: itemId,
      quantity,
    })
    .returning("*");
};

// Update item quantity
const updateLine = (cartId, { itemType, itemId }, quantity) => {
  const column = itemType === "sticker" ? "product_id" : "pack_id";

  return knex("cart_items")
    .where({ card_id: cartId })
    .where(column, itemId)
    .update({ quantity })
    .returning("*");
};

// Remove item from cart
const removeLine = async (cartId, line) => {
  const row = await findLine(cartId, line);

  if (row) {
    return knex("cart_items").where({ id: row.id }).del();
  }

  return 0;
};

// Clear cart
const clear = (cartId) => knex("cart_items").where({ card_id: cartId }).del();

// Format product information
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

// Format pack information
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

// Get cart with complete product information
const getCartWithItems = async (userId) => {
  const cart = await knex("carts").where({ user_id: userId }).first();

  if (!cart) return { items: [] };

  const lines = await knex("cart_items")
    .where({ card_id: cart.id })
    .select("id", "product_id", "pack_id", "quantity")
    .orderBy("id", "asc");

  if (!lines.length) {
    return { ...cart, items: [] };
  }

  const productIds = lines
    .filter((item) => item.product_id !== null)
    .map((item) => item.product_id);

  const packIds = lines
    .filter((item) => item.pack_id !== null)
    .map((item) => item.pack_id);

  const [products, packs] = await Promise.all([
    productIds.length
      ? knex("products").whereIn("id", productIds)
      : Promise.resolve([]),

    packIds.length ? knex("packs").whereIn("id", packIds) : Promise.resolve([]),
  ]);

  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));

  const packMap = Object.fromEntries(packs.map((p) => [p.id, p]));

  const items = lines.map((line) => {
    const base = {
      id: line.id,
      quantity: line.quantity,
    };

    if (line.product_id !== null) {
      const product = productMap[line.product_id];

      return {
        ...base,
        itemType: "sticker",
        product: product ? shapeProduct(product) : null,
      };
    }

    if (line.pack_id !== null) {
      const pack = packMap[line.pack_id];

      return {
        ...base,
        itemType: "pack",
        pack: pack ? shapePack(pack) : null,
      };
    }

    return base;
  });

  return { ...cart, items };
};

// Resolve product or pack before adding to cart
const resolveLine = async (itemType, itemId) => {
  if (itemType === "sticker") {
    const row = await knex("products").where({ id: itemId }).first();

    return row
      ? {
          name: row.product_name,
          image: row.product_image,
          price: Number(row.product_price),
          stock: row.product_stock_qty,
          status: row.product_status,
        }
      : null;
  }

  if (itemType === "pack") {
    const row = await knex("packs").where({ id: itemId }).first();

    return row
      ? {
          name: row.pack_name,
          image: row.pack_image,
          price: Number(row.pack_price),
          stock: row.pack_stock_qty,
          status: row.pack_status,
        }
      : null;
  }

  return null;
};

module.exports = {
  TYPE_TABLES,
  getOrCreateCart,
  findLine,
  addLine,
  updateLine,
  removeLine,
  clear,
  getCartWithItems,
  resolveLine,
};
