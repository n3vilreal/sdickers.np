const Order = require("../../model/orderModel");
const Cart = require("../../model/cartModel");

const VALID_TYPES = ["sticker", "pack", "poster", "clothing"];
const VALID_STATUSES = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled"];
const VALID_PAYMENT_METHODS = ["Cash on Delivery", "eSewa", "Khalti"];

const shapeOrder = async (o) => {
  const items = await Order.findItemsByOrder(o.id);
  return {
    _id: o.id,
    id: o.id,
    user: o.user_id,
    customerName: o.customer_name,
    customerPhone: o.customer_phone,
    customerEmail: o.customer_email,
    deliveryAddress: o.delivery_address,
    totalAmount: Number(o.total_amount),
    paymentMethod: o.payment_method,
    orderStatus: o.order_status,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    items: items.map((i) => ({
      itemType: i.item_type,
      itemId: i.item_id,
      variantId: i.variant_id,
      name: i.item_name,
      image: i.item_image,
      variantLabel: i.variant_label || "",
      quantity: i.quantity,
      price: Number(i.price),
    })),
  };
};

/** Merges each client line with the live catalog (authoritative price, name, stock). */
const buildOrderItems = async (items) => {
  const built = [];
  for (const raw of items) {
    const itemType = raw.itemType;
    const itemId = Number(raw.itemId);
    const variantId =
      raw.variantId === undefined || raw.variantId === null || raw.variantId === ""
        ? null
        : Number(raw.variantId);
    const quantity = Number(raw.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Item quantity is invalid");
    }
    if (!VALID_TYPES.includes(itemType) || !Number.isInteger(itemId) || itemId <= 0) {
      throw new Error("One of the ordered items is invalid");
    }

    const resolved = await Cart.resolveLine(itemType, itemId, variantId);
    if (!resolved) {
      throw new Error("One of the ordered items is no longer available");
    }
    if (resolved.status === "unavailable") {
      throw new Error(`${resolved.name} is no longer available`);
    }
    if (resolved.stock < quantity) {
      throw new Error(`Only ${resolved.stock} left of ${resolved.name}`);
    }

    const variantLabel = raw.variantLabel || "";
    built.push({
      itemType,
      itemId,
      variantId: resolved.variantId,
      name: resolved.name,
      image: resolved.image,
      variantLabel,
      quantity,
      price: resolved.price,
    });
  }

  // Recompute the total server-side so a tampered client can't set its own price.
  const totalAmount = built.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items: built, totalAmount };
};

const variantLabelFromPayload = (raw) => {
  if (raw.variantLabel) return String(raw.variantLabel);
  const parts = [raw.size, raw.color].filter((p) => p !== undefined && p !== null && p !== "");
  return parts.join(" / ");
};

exports.createOrder = async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      items,
      paymentMethod,
    } = req.body;
    if (!customerName || !customerPhone || !deliveryAddress) {
      return res.status(400).json({ message: "Please provide all required details" });
    }
    if (!items || !items.length) {
      return res.status(400).json({ message: "Your cart is empty" });
    }
    if (paymentMethod && !VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    const normalised = items.map((raw) => ({
      ...raw,
      itemType: raw.itemType || (raw.pack ? "pack" : raw.poster ? "poster" : raw.clothing ? "clothing" : "sticker"),
      itemId: raw.itemId ?? raw.product ?? raw.pack ?? raw.poster ?? raw.clothing,
      variantLabel: variantLabelFromPayload(raw),
    }));

    const { items: built, totalAmount } = await buildOrderItems(normalised);

    const order = await Order.create(
      {
        user_id: req.user ? req.user.id : null,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        delivery_address: deliveryAddress,
        total_amount: totalAmount,
        payment_method: paymentMethod,
      },
      built
    );
    const shaped = await shapeOrder(order);
    res.status(201).json({ message: "Order placed successfully", data: shaped });
  } catch (error) {
    const known = [
      "is no longer available",
      "left of",
      "is invalid",
    ].some((fragment) => error.message.includes(fragment));
    res.status(known ? 400 : 500).json({ message: error.message });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const rows = await Order.findMyOrders(req.user.id);
    const data = await Promise.all(rows.map(shapeOrder));
    res.status(200).json({ total: data.length, data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const rows = await Order.findAll();
    const data = await Promise.all(rows.map(shapeOrder));
    res.status(200).json({ total: data.length, data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSingleOrder = async (req, res) => {
  try {
    const o = await Order.findById(req.params.id);
    if (!o) return res.status(404).json({ message: "Order not found" });
    res.status(200).json({ data: await shapeOrder(o) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    if (!VALID_STATUSES.includes(orderStatus)) {
      return res.status(400).json({ message: "Invalid order status" });
    }
    const [updated] = await Order.updateStatus(req.params.id, orderStatus);
    if (!updated) return res.status(404).json({ message: "Order not found" });
    res.status(200).json({ message: "Order status updated", data: await shapeOrder(updated) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const deleted = await Order.remove(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Order not found" });
    res.status(200).json({ message: "Order deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.trackOrder = async (req, res) => {
  try {
    const { customerPhone } = req.body;
    if (!customerPhone) {
      return res.status(400).json({ message: "Phone number is required" });
    }
    const rows = await Order.findByPhoneAndUser(req.user.id, customerPhone);
    const data = await Promise.all(rows.map(shapeOrder));
    res.status(200).json({ total: data.length, data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
