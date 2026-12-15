/**
 * Repair databases where the unified cart/order migration is recorded as
 * complete but the schema is still the old product_id/pack_id layout.
 *
 * Every change is idempotent, so this migration is safe on a database that was
 * already fully migrated.
 */
exports.up = async function (knex) {
  await knex.transaction(async (trx) => {
    const hasColumn = async (table, column) => {
      const row = await trx("information_schema.columns")
        .where({ table_name: table, column_name: column })
        .first();
      return Boolean(row);
    };

    const hasConstraint = async (table, constraint) => {
      const row = await trx("information_schema.table_constraints")
        .where({ table_name: table, constraint_name: constraint })
        .first();
      return Boolean(row);
    };

    const hasIndex = async (index) => {
      const row = await trx("pg_indexes")
        .where({ schemaname: "public", indexname: index })
        .first();
      return Boolean(row);
    };

    // ---- cart_items ----
    if (
      (await hasColumn("cart_items", "product_id")) ||
      (await hasColumn("cart_items", "pack_id"))
    ) {
      if (!(await hasColumn("cart_items", "item_type"))) {
        await trx.raw(`ALTER TABLE cart_items ADD COLUMN item_type varchar(255)`);
      }
      if (!(await hasColumn("cart_items", "item_id"))) {
        await trx.raw(`ALTER TABLE cart_items ADD COLUMN item_id integer`);
      }
      if (!(await hasColumn("cart_items", "variant_id"))) {
        await trx.raw(`ALTER TABLE cart_items ADD COLUMN variant_id integer`);
      }

      if (await hasColumn("cart_items", "product_id")) {
        await trx.raw(
          `UPDATE cart_items SET item_type = 'sticker', item_id = product_id WHERE product_id IS NOT NULL`,
        );
      }
      if (await hasColumn("cart_items", "pack_id")) {
        await trx.raw(
          `UPDATE cart_items SET item_type = 'pack', item_id = pack_id WHERE pack_id IS NOT NULL`,
        );
      }

      await trx.raw(
        `DELETE FROM cart_items WHERE item_type IS NULL OR item_id IS NULL`,
      );

      for (const constraint of [
        "cart_items_cart_id_product_id_unique",
        "cart_items_cart_id_pack_id_unique",
      ]) {
        if (await hasConstraint("cart_items", constraint)) {
          await trx.raw(`ALTER TABLE cart_items DROP CONSTRAINT "${constraint}"`);
        }
      }

      if (await hasColumn("cart_items", "product_id")) {
        await trx.raw(`ALTER TABLE cart_items DROP COLUMN product_id`);
      }
      if (await hasColumn("cart_items", "pack_id")) {
        await trx.raw(`ALTER TABLE cart_items DROP COLUMN pack_id`);
      }

      await trx.raw(`ALTER TABLE cart_items ALTER COLUMN item_type SET NOT NULL`);
      await trx.raw(`ALTER TABLE cart_items ALTER COLUMN item_id SET NOT NULL`);

      if (!(await hasIndex("cart_items_cart_line_unique"))) {
        await trx.raw(
          `CREATE UNIQUE INDEX cart_items_cart_line_unique
             ON cart_items (cart_id, item_type, item_id)
            WHERE variant_id IS NULL`,
        );
      }
      if (!(await hasIndex("cart_items_cart_variant_unique"))) {
        await trx.raw(
          `CREATE UNIQUE INDEX cart_items_cart_variant_unique
             ON cart_items (cart_id, item_type, item_id, variant_id)
            WHERE variant_id IS NOT NULL`,
        );
      }
    }

    // ---- order_items ----
    if (
      (await hasColumn("order_items", "product_id")) ||
      (await hasColumn("order_items", "pack_id"))
    ) {
      if (!(await hasColumn("order_items", "item_type"))) {
        await trx.raw(`ALTER TABLE order_items ADD COLUMN item_type varchar(255)`);
      }
      if (!(await hasColumn("order_items", "item_id"))) {
        await trx.raw(`ALTER TABLE order_items ADD COLUMN item_id integer`);
      }
      if (!(await hasColumn("order_items", "variant_id"))) {
        await trx.raw(`ALTER TABLE order_items ADD COLUMN variant_id integer`);
      }
      if (!(await hasColumn("order_items", "item_name"))) {
        await trx.raw(
          `ALTER TABLE order_items ADD COLUMN item_name varchar(255) DEFAULT ''`,
        );
      }
      if (!(await hasColumn("order_items", "item_image"))) {
        await trx.raw(
          `ALTER TABLE order_items ADD COLUMN item_image varchar(255) DEFAULT ''`,
        );
      }
      if (!(await hasColumn("order_items", "variant_label"))) {
        await trx.raw(
          `ALTER TABLE order_items ADD COLUMN variant_label varchar(255) DEFAULT ''`,
        );
      }

      if (await hasColumn("order_items", "product_id")) {
        await trx.raw(
          `UPDATE order_items SET item_type = 'sticker', item_id = product_id WHERE product_id IS NOT NULL`,
        );
        await trx.raw(
          `UPDATE order_items oi
              SET item_name = p.product_name, item_image = p.product_image
             FROM products p
            WHERE oi.product_id = p.id`,
        );
      }
      if (await hasColumn("order_items", "pack_id")) {
        await trx.raw(
          `UPDATE order_items SET item_type = 'pack', item_id = pack_id WHERE pack_id IS NOT NULL`,
        );
        await trx.raw(
          `UPDATE order_items oi
              SET item_name = k.pack_name, item_image = k.pack_image
             FROM packs k
            WHERE oi.pack_id = k.id`,
        );
      }

      await trx.raw(
        `DELETE FROM order_items WHERE item_type IS NULL OR item_id IS NULL`,
      );

      if (await hasColumn("order_items", "product_id")) {
        await trx.raw(`ALTER TABLE order_items DROP COLUMN product_id`);
      }
      if (await hasColumn("order_items", "pack_id")) {
        await trx.raw(`ALTER TABLE order_items DROP COLUMN pack_id`);
      }

      await trx.raw(`ALTER TABLE order_items ALTER COLUMN item_type SET NOT NULL`);
      await trx.raw(`ALTER TABLE order_items ALTER COLUMN item_id SET NOT NULL`);
    }
  });
};

exports.down = async function () {
  // This repair is intentionally irreversible; the original migration's down
  // function remains the canonical rollback path.
};
