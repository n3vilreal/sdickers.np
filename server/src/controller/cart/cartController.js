const Cart = require("../../model/cartModel");

const VALID_TYPES = ["sticker", "pack", "poster", "clothing"];

/**
 * Accepts both the new generic shape
 *   { itemType, itemId, variantId, quantity }
 * and the legacy per-type keys
 *   { productId } / { packId } / { posterId, variantId } / { clothingId, variantId }
 */
const parseLine = (body = {}, params = {}) => {
  let itemType = body.itemType;
  let itemId = body.itemId;
  let variantId = body.variantId ?? null;

  if (!itemType) {
    if (body.productId || params.productId) {
      itemType = "sticker";
      itemId = body.productId ?? params.productId;
    } else if (body.packId || params.packId) {
      itemType = "pack";
      itemId = body.packId ?? params.packId;
    } else if (body.posterId) {
      itemType = "poster";
      itemId = body.posterId;
    } else if (body.clothingId) {
      itemType = "clothing";
      itemId = body.clothingId;
    }
  }

  return {
    itemType,
    itemId: itemId === undefined || itemId === null || itemId === "" ? null : Number(itemId),
    variantId: variantId === undefined || variantId === null || variantId === "" ? null : Number(variantId),
  };
};

const validateLine = (line) => {
  if (!line.itemType || !VALID_TYPES.includes(line.itemType)) {
    return "A valid item type is required (sticker, pack, poster or clothing)";
  }
  if (!Number.isInteger(line.itemId) || line.itemId <= 0) {
    return "A valid item id is required";
  }
  return null;
};

exports.addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const line = parseLine(req.body || {});
    const invalid = validateLine(line);
    if (invalid) return res.status(400).json({ message: invalid });

    const quantity = Number(req.body?.quantity) || 1;
    if (quantity < 1) {
      return res.status(400).json({ message: "Quantity should be greater than 0" });
    }

    const resolved = await Cart.resolveLine(line.itemType, line.itemId, line.variantId);
    if (!resolved) {
      return res.status(404).json({ message: "That item is no longer available" });
    }

    const cart = await Cart.getOrCreateCart(userId);
    const existing = await Cart.findLine(cart.id, line);
    if (existing) {
      await Cart.updateLine(cart.id, line, (existing.quantity || 0) + quantity);
    } else {
      await Cart.addLine(cart.id, { ...line, quantity });
    }
    const data = await Cart.getCartWithItems(userId);
    res.status(200).json({ message: "Added to cart", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCart = async (req, res) => {
  try {
    const data = await Cart.getCartWithItems(req.user.id);
    res.status(200).json({ data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCart = async (req, res) => {
  try {
    const quantity = Number(req.body?.quantity);
    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: "Quantity should be greater than 0" });
    }
    const line = parseLine(req.body || {}, req.params);
    const invalid = validateLine(line);
    if (invalid) return res.status(400).json({ message: invalid });

    const cart = await Cart.getOrCreateCart(req.user.id);
    const existing = await Cart.findLine(cart.id, line);
    if (!existing) {
      return res.status(404).json({ message: "Item not found in cart" });
    }
    await Cart.updateLine(cart.id, line, quantity);
    const data = await Cart.getCartWithItems(req.user.id);
    res.status(200).json({ message: "Cart updated successfully", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.removeFromCart = async (req, res) => {
  try {
    const line = parseLine(req.body || {}, req.params);
    const invalid = validateLine(line);
    if (invalid) return res.status(400).json({ message: invalid });

    const cart = await Cart.getOrCreateCart(req.user.id);
    await Cart.removeLine(cart.id, line);
    const data = await Cart.getCartWithItems(req.user.id);
    res.status(200).json({ message: "Removed from cart", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.clearCart = async (req, res) => {
  try {
    const cart = await Cart.getOrCreateCart(req.user.id);
    await Cart.clear(cart.id);
    res.status(200).json({ message: "Cart cleared successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
