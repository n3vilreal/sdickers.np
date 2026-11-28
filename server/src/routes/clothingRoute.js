const {
  createClothing,
  getAllClothing,
  getSingleClothing,
  updateClothing,
  deleteClothing,
} = require("../controller/admin/clothing/clothingController");
const isAuthenticated = require("../middleware/isAuthenticated");
const isAdmin = require("../middleware/isAdmin");
const router = require("express").Router();
router.route("/clothing").post(isAuthenticated, isAdmin, createClothing);
router.route("/clothing").get(getAllClothing);
router.route("/clothing/:id").get(getSingleClothing);
router.route("/clothing/:id").patch(isAuthenticated, isAdmin, updateClothing);
router.route("/clothing/:id").delete(isAuthenticated, isAdmin, deleteClothing);
module.exports = router;
