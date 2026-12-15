const db = require("./knex");

/**
 * The cart/order code uses polymorphic lines (item_type, item_id, variant_id).
 * Some deployed databases still contain the older product_id/pack_id schema,
 * which makes every cart query fail with "column item_type does not exist".
 *
 * This repair is intentionally idempotent. It is safe to run on every API
 * cold start and also safe against a database that was only partially
 * migrated before.
 */
let repairPromise = null;

exports.ensureUnifiedSchema = async () => {
  if (repairPromise) return repairPromise;

  repairPromise = db
    .transaction(async (trx) => {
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
      const legacyCart =
        (await hasColumn("cart_items", "product_id")) ||
        (await hasColumn("cart_items", "pack_id"));

      if (legacyCart) {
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
      // Checkout uses the same line format, so repair this too to prevent the
      // next error appearing at order time.
      const legacyOrders =
        (await hasColumn("order_items", "product_id")) ||
        (await hasColumn("order_items", "pack_id"));

      if (legacyOrders) {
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
    })
    .catch((error) => {
      // Allow a later request to retry if the first cold start failed.
      repairPromise = null;
      throw error;
    });

  return repairPromise;
};
