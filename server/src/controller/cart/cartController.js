const Cart = require("../../model/cartModel");

const VALID_TYPES = ["sticker", "pack", "poster", "clothing"];

/**
 * Accepts both the generic shape
 *   { itemType, itemId, variantId, quantity }
 * and the legacy per-type keys
 *   { productId } / { packId } / { posterId } / { clothingId }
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
    } else if (body.posterId || params.posterId) {
      itemType = "poster";
      itemId = body.posterId ?? params.posterId;
    } else if (body.clothingId || params.clothingId) {
      itemType = "clothing";
      itemId = body.clothingId ?? params.clothingId;
    }
  }

  const toId = (value) =>
    value === undefined || value === null || value === "" ? null : Number(value);

  return { itemType, itemId: toId(itemId), variantId: toId(variantId) };
};

const validateLine = (line) => {
  if (!line.itemType || !VALID_TYPES.includes(line.itemType)) {
    return "A valid item type is required (sticker, pack, poster or clothing)";
  }
  if (!Number.isInteger(line.itemId) || line.itemId <= 0) {
    return "A valid item id is required";
  }
  if (line.variantId !== null && !Number.isInteger(line.variantId)) {
    return "A valid variant id is required";
  }
  return null;
};

const serverError = (res, label, error) => {
  console.error(label, error);
  // Never expose raw SQL/Postgres errors to clients; they can reveal schema,
  // table names, and connection details.
  res.status(500).json({ message: "Could not update the cart. Please try again." });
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

    const resolved = await Cart.resolveLine(line.itemType, line.itemId, line.variantId);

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
      await Cart.addLine(cart.id, { ...line, quantity });
    }

    const data = await Cart.getCartWithItems(userId);

    res.status(200).json({
      message: "Added to cart",
      data,
    });
  } catch (error) {
    serverError(res, "Add to cart error:", error);
  }
};

// GET CART
exports.getCart = async (req, res) => {
  try {
    const data = await Cart.getCartWithItems(req.user.id);

    res.status(200).json({ data });
  } catch (error) {
    serverError(res, "Get cart error:", error);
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

    const resolved = await Cart.resolveLine(line.itemType, line.itemId, line.variantId);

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
    serverError(res, "Update cart error:", error);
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
    serverError(res, "Remove from cart error:", error);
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
    serverError(res, "Clear cart error:", error);
  }
};
