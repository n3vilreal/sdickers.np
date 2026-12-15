const Cart = require("../../model/cartModel");

const VALID_TYPES = ["sticker", "pack"];

/**
 * Accepts:
 * { itemType, itemId, quantity }
 *
 * Legacy:
 * { productId }
 * { packId }
 */

const parseLine = (body = {}, params = {}) => {
  let itemType = body.itemType;
  let itemId = body.itemId;

  if (!itemType) {
    if (body.productId || params.productId) {
      itemType = "sticker";
      itemId = body.productId ?? params.productId;
    } else if (body.packId || params.packId) {
      itemType = "pack";
      itemId = body.packId ?? params.packId;
    }
  }

  return {
    itemType,
    itemId:
      itemId === undefined || itemId === null || itemId === ""
        ? null
        : Number(itemId),
  };
};

const validateLine = (line) => {
  if (!line.itemType || !VALID_TYPES.includes(line.itemType)) {
    return "A valid item type is required (sticker or pack)";
  }

  if (!Number.isInteger(line.itemId) || line.itemId <= 0) {
    return "A valid item id is required";
  }

  return null;
};

// ADD TO CART
exports.addToCart = async (req, res) => {
  try {
    const userId = req.user.id;

    const line = parseLine(req.body || {});
    const invalid = validateLine(line);

    if (invalid) {
      return res.status(400).json({ message: invalid });
    }

    const quantity = Number(req.body?.quantity) || 1;

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: "Quantity should be greater than 0",
      });
    }

    const resolved = await Cart.resolveLine(line.itemType, line.itemId);

    if (!resolved) {
      return res.status(404).json({
        message: "That item is no longer available",
      });
    }

    if (resolved.status !== "available" || Number(resolved.stock) < quantity) {
      return res.status(400).json({
        message: "Item is unavailable or insufficient stock",
      });
    }

    const cart = await Cart.getOrCreateCart(userId);

    const existing = await Cart.findLine(cart.id, line);

    const newQuantity = (existing?.quantity || 0) + quantity;

    if (Number(resolved.stock) < newQuantity) {
      return res.status(400).json({
        message: "Not enough stock available",
      });
    }

    if (existing) {
      await Cart.updateLine(cart.id, line, newQuantity);
    } else {
      await Cart.addLine(cart.id, {
        ...line,
        quantity,
      });
    }

    const data = await Cart.getCartWithItems(userId);

    res.status(200).json({
      message: "Added to cart",
      data,
    });
  } catch (error) {
  console.error("ADD TO CART ERROR:", error);

  res.status(500).json({
    message: error.message,
    code: error.code,
    detail: error.detail,
    table: error.table,
    column: error.column,
  });
}
;

// GET CART
exports.getCart = async (req, res) => {
  try {
    const data = await Cart.getCartWithItems(req.user.id);

    res.status(200).json({ data });
  } catch (error) {
    console.error("Get cart error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE CART
exports.updateCart = async (req, res) => {
  try {
    const quantity = Number(req.body?.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        message: "Quantity should be greater than 0",
      });
    }

    const line = parseLine(req.body || {}, req.params);
    const invalid = validateLine(line);

    if (invalid) {
      return res.status(400).json({ message: invalid });
    }

    const cart = await Cart.getOrCreateCart(req.user.id);

    const existing = await Cart.findLine(cart.id, line);

    if (!existing) {
      return res.status(404).json({
        message: "Item not found in cart",
      });
    }

    const resolved = await Cart.resolveLine(line.itemType, line.itemId);

    if (
      !resolved ||
      resolved.status !== "available" ||
      Number(resolved.stock) < quantity
    ) {
      return res.status(400).json({
        message: "Item unavailable or insufficient stock",
      });
    }

    await Cart.updateLine(cart.id, line, quantity);

    const data = await Cart.getCartWithItems(req.user.id);

    res.status(200).json({
      message: "Cart updated successfully",
      data,
    });
  } catch (error) {
    console.error("Update cart error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// REMOVE FROM CART
exports.removeFromCart = async (req, res) => {
  try {
    const line = parseLine(req.body || {}, req.params);
    const invalid = validateLine(line);

    if (invalid) {
      return res.status(400).json({ message: invalid });
    }

    const cart = await Cart.getOrCreateCart(req.user.id);

    await Cart.removeLine(cart.id, line);

    const data = await Cart.getCartWithItems(req.user.id);

    res.status(200).json({
      message: "Removed from cart",
      data,
    });
  } catch (error) {
    console.error("Remove from cart error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// CLEAR CART
exports.clearCart = async (req, res) => {
  try {
    const cart = await Cart.getOrCreateCart(req.user.id);

    await Cart.clear(cart.id);

    res.status(200).json({
      message: "Cart cleared successfully",
    });
  } catch (error) {
    console.error("Clear cart error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
};