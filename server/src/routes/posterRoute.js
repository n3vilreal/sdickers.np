const {
  createPoster,
  getAllPosters,
  getSinglePoster,
  updatePoster,
  deletePoster,
} = require("../controller/admin/poster/posterController");
const isAuthenticated = require("../middleware/isAuthenticated");
const isAdmin = require("../middleware/isAdmin");
const router = require("express").Router();
router.route("/poster").post(isAuthenticated, isAdmin, createPoster);
router.route("/posters").get(getAllPosters);
router.route("/poster/:id").get(getSinglePoster);
router.route("/poster/:id").patch(isAuthenticated, isAdmin, updatePoster);
router.route("/poster/:id").delete(isAuthenticated, isAdmin, deletePoster);
module.exports = router;
