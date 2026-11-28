/**
 * Posters + clothing, and a unified cart/order line format.
 *
 * cart_items and order_items used to have one nullable column per sellable
 * type (product_id, pack_id). Adding two more types would mean four nullable
 * columns and four partial unique constraints, so instead they now hold a
 * polymorphic line: (item_type, item_id, variant_id).
 *
 * item_type: 'sticker' | 'pack' | 'poster' | 'clothing'
 * variant_id points at poster_variants.id / clothing_variants.id for sized
 * goods, and is NULL for stickers and packs.
 *
 * order_items also gains name/image snapshots so an order still renders
 * correctly after a product is deleted or renamed.
 */

exports.up = async function (knex) {
  await knex.schema.createTable("posters", (table) => {
    table.increments("id").primary();
    table.string("poster_name").notNullable();
    table.text("poster_description").notNullable();
    table.string("poster_image").defaultTo("");
    table.decimal("poster_price").notNullable();
    table.integer("poster_stock_qty").notNullable().defaultTo(0);
    table.enu("poster_status", ["available", "unavailable"]).defaultTo("available");
    table.string("poster_material").defaultTo("");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("poster_variants", (table) => {
    table.increments("id").primary();
    table
      .integer("poster_id")
      .notNullable()
      .references("id")
      .inTable("posters")
      .onDelete("CASCADE");
    table.string("size").notNullable();
    table.decimal("price").notNullable();
    table.integer("stock_qty").notNullable().defaultTo(0);
    table.unique(["poster_id", "size"]);
  });

  await knex.schema.createTable("clothing", (table) => {
    table.increments("id").primary();
    table.string("clothing_name").notNullable();
    table.text("clothing_description").notNullable();
    table.string("clothing_image").defaultTo("");
    table.decimal("clothing_price").notNullable();
    table.integer("clothing_stock_qty").notNullable().defaultTo(0);
    table.string("clothing_category").notNullable();
    table.enu("clothing_status", ["available", "unavailable"]).defaultTo("available");
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.timestamp("updated_at").defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("clothing_variants", (table) => {
    table.increments("id").primary();
    table
      .integer("clothing_id")
      .notNullable()
      .references("id")
      .inTable("clothing")
      .onDelete("CASCADE");
    table.string("size").notNullable();
    table.string("color").notNullable();
    table.decimal("price").notNullable();
    table.integer("stock_qty").notNullable().defaultTo(0);
    table.unique(["clothing_id", "size", "color"]);
  });

  // --- cart_items: product_id/pack_id -> (item_type, item_id, variant_id) ---
  await knex.schema.alterTable("cart_items", (table) => {
    table.string("item_type");
    table.integer("item_id");
    table.integer("variant_id");
  });

  await knex.raw(
    "UPDATE cart_items SET item_type = 'sticker', item_id = product_id WHERE product_id IS NOT NULL",
  );
  await knex.raw(
    "UPDATE cart_items SET item_type = 'pack', item_id = pack_id WHERE pack_id IS NOT NULL",
  );
  await knex.raw("DELETE FROM cart_items WHERE item_type IS NULL OR item_id IS NULL");

  await knex.schema.alterTable("cart_items", (table) => {
    table.dropUnique(["cart_id", "product_id"]);
    table.dropUnique(["cart_id", "pack_id"]);
    table.dropColumn("product_id");
    table.dropColumn("pack_id");
  });

  await knex.raw("ALTER TABLE cart_items ALTER COLUMN item_type SET NOT NULL");
  await knex.raw("ALTER TABLE cart_items ALTER COLUMN item_id SET NOT NULL");

  // Postgres treats NULLs as distinct in a UNIQUE constraint, so the
  // "no variant" case needs its own partial index.
  await knex.raw(
    `CREATE UNIQUE INDEX cart_items_cart_line_unique
       ON cart_items (cart_id, item_type, item_id)
       WHERE variant_id IS NULL`,
  );
  await knex.raw(
    `CREATE UNIQUE INDEX cart_items_cart_variant_unique
       ON cart_items (cart_id, item_type, item_id, variant_id)
       WHERE variant_id IS NOT NULL`,
  );

  // --- order_items: same treatment, plus name/image snapshots ---
  await knex.schema.alterTable("order_items", (table) => {
    table.string("item_type");
    table.integer("item_id");
    table.integer("variant_id");
    table.string("item_name").defaultTo("");
    table.string("item_image").defaultTo("");
    table.string("variant_label").defaultTo("");
  });

  await knex.raw(
    "UPDATE order_items SET item_type = 'sticker', item_id = product_id WHERE product_id IS NOT NULL",
  );
  await knex.raw(
    "UPDATE order_items SET item_type = 'pack', item_id = pack_id WHERE pack_id IS NOT NULL",
  );
  await knex.raw(
    `UPDATE order_items oi
        SET item_name = p.product_name, item_image = p.product_image
       FROM products p
      WHERE oi.product_id = p.id`,
  );
  await knex.raw(
    `UPDATE order_items oi
        SET item_name = k.pack_name, item_image = k.pack_image
       FROM packs k
      WHERE oi.pack_id = k.id`,
  );
  await knex.raw("DELETE FROM order_items WHERE item_type IS NULL OR item_id IS NULL");

  await knex.schema.alterTable("order_items", (table) => {
    table.dropColumn("product_id");
    table.dropColumn("pack_id");
  });

  await knex.raw("ALTER TABLE order_items ALTER COLUMN item_type SET NOT NULL");
  await knex.raw("ALTER TABLE order_items ALTER COLUMN item_id SET NOT NULL");
};

exports.down = async function (knex) {
  await knex.schema.alterTable("order_items", (table) => {
    table.integer("product_id").references("id").inTable("products");
    table
      .integer("pack_id")
      .references("id")
      .inTable("packs")
      .onDelete("CASCADE");
  });
  await knex.raw(
    "UPDATE order_items SET product_id = item_id WHERE item_type = 'sticker'",
  );
  await knex.raw("UPDATE order_items SET pack_id = item_id WHERE item_type = 'pack'");
  await knex.raw("DELETE FROM order_items WHERE item_type IN ('poster', 'clothing')");

  await knex.schema.alterTable("order_items", (table) => {
    table.dropColumn("item_type");
    table.dropColumn("item_id");
    table.dropColumn("variant_id");
    table.dropColumn("item_name");
    table.dropColumn("item_image");
    table.dropColumn("variant_label");
  });

  await knex.schema.alterTable("cart_items", (table) => {
    table.integer("product_id").references("id").inTable("products").onDelete("CASCADE");
    table
      .integer("pack_id")
      .references("id")
      .inTable("packs")
      .onDelete("CASCADE");
  });
  await knex.raw(
    "UPDATE cart_items SET product_id = item_id WHERE item_type = 'sticker'",
  );
  await knex.raw("UPDATE cart_items SET pack_id = item_id WHERE item_type = 'pack'");
  await knex.raw("DELETE FROM cart_items WHERE item_type IN ('poster', 'clothing')");

  await knex.raw("DROP INDEX IF EXISTS cart_items_cart_line_unique");
  await knex.raw("DROP INDEX IF EXISTS cart_items_cart_variant_unique");

  await knex.schema.alterTable("cart_items", (table) => {
    table.dropColumn("item_type");
    table.dropColumn("item_id");
    table.dropColumn("variant_id");
    table.unique(["cart_id", "product_id"]);
    table.unique(["cart_id", "pack_id"]);
  });

  await knex.schema.dropTableIfExists("clothing_variants");
  await knex.schema.dropTableIfExists("clothing");
  await knex.schema.dropTableIfExists("poster_variants");
  await knex.schema.dropTableIfExists("posters");
};
