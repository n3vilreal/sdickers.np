const router = require("express").Router();
const {
  addToCart,
  getCart,
  updateCart,
  removeFromCart,
  clearCart,
} = require("../controller/cart/cartController");
const isAuthenticated = require("../middleware/isAuthenticated");
router.post("/cart/add", isAuthenticated, addToCart);
router.get("/cart", isAuthenticated, getCart);
router.delete("/cart/clear", isAuthenticated, clearCart);

// Generic line endpoints — preferred by new clients.
router.patch("/cart/line", isAuthenticated, updateCart);
router.delete("/cart/line", isAuthenticated, removeFromCart);

// Legacy per-type paths, kept so older frontend builds keep working.
router.patch("/cart/update/:productId", isAuthenticated, updateCart);
router.patch("/cart/update/pack/:packId", isAuthenticated, updateCart);
router.delete("/cart/remove/:productId", isAuthenticated, removeFromCart);
router.delete("/cart/remove/pack/:packId", isAuthenticated, removeFromCart);
module.exports = router;
