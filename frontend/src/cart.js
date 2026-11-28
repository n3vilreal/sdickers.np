/**
 * Helpers for the unified cart/order line format.
 *
 * A cart line is (itemType, itemId, variantId):
 *   - sticker / pack: variantId is always null
 *   - poster: variantId points at a poster_variants row (size)
 *   - clothing: variantId points at a clothing_variants row (size + color)
 *
 * GET /cart returns items shaped like:
 *   { id, itemType, quantity, product? | pack? | poster? | clothing? }
 */

export const ITEM_TYPES = ["sticker", "pack", "poster", "clothing"];

export const TYPE_META = {
  sticker: { label: "Sticker", badge: null, detailPath: (id) => `/product/${id}` },
  pack: { label: "Pack", badge: "PACK", detailPath: (id) => `/pack/${id}` },
  poster: { label: "Poster", badge: "POSTER", detailPath: (id) => `/poster/${id}` },
  clothing: { label: "Clothing", badge: "MERCH", detailPath: (id) => `/clothing/${id}` },
};

export const typePlaceholder = (itemType) =>
  `https://placehold.co/300x300/181818/00ff66?text=${TYPE_META[itemType]?.label || "Item"}`;

/**
 * Normalises a cart item into one render-friendly shape, or null when the
 * backing catalog entry was deleted (backend returns the key with null).
 */
export const cartEntry = (item) => {
  if (!item) return null;
  const { itemType } = item;
  if (itemType === "sticker" && item.product) {
    const p = item.product;
    return {
      itemType,
      itemId: p._id ?? p.id,
      variantId: null,
      name: p.productName,
      image: p.productImage,
      price: p.productPrice,
      variantLabel: "",
      subLabel: p.productCategory || "Sticker",
      detailPath: `/product/${p._id ?? p.id}`,
    };
  }
  if (itemType === "pack" && item.pack) {
    const p = item.pack;
    return {
      itemType,
      itemId: p._id ?? p.id,
      variantId: null,
      name: p.packName,
      image: p.packImage,
      price: p.packPrice,
      variantLabel: "",
      subLabel: "Sticker Pack",
      detailPath: `/pack/${p._id ?? p.id}`,
    };
  }
  if (itemType === "poster" && item.poster) {
    const p = item.poster;
    return {
      itemType,
      itemId: p._id ?? p.id,
      variantId: p.variantId ?? null,
      name: p.posterName,
      image: p.posterImage,
      price: p.posterPrice,
      variantLabel: p.posterSize ? `Size: ${p.posterSize}` : "",
      subLabel: p.posterMaterial ? `Poster · ${p.posterMaterial}` : "Poster",
      detailPath: `/poster/${p._id ?? p.id}`,
    };
  }
  if (itemType === "clothing" && item.clothing) {
    const c = item.clothing;
    const parts = [];
    if (c.clothingSize) parts.push(`Size: ${c.clothingSize}`);
    if (c.clothingColor) parts.push(c.clothingColor);
    return {
      itemType,
      itemId: c._id ?? c.id,
      variantId: c.variantId ?? null,
      name: c.clothingName,
      image: c.clothingImage,
      price: c.clothingPrice,
      variantLabel: parts.join(" / "),
      subLabel: c.clothingCategory || "Clothing",
      detailPath: `/clothing/${c._id ?? c.id}`,
    };
  }
  return null;
};

/** Body for PATCH/DELETE /cart/line and the variant-aware /cart/add. */
export const lineBody = (item, extra = {}) => {
  const entry = cartEntry(item) || {};
  const itemType = item.itemType || entry.itemType;
  return {
    itemType,
    itemId: entry.itemId ?? item.itemId,
    variantId: entry.variantId ?? item.variantId ?? null,
    ...extra,
  };
};

export const isValidCartItem = (item) => cartEntry(item) !== null;
