const express = require("express");
const requireCustomer = require("../middleware/requireCustomer");
const cartController = require("../controllers/cartController");

const router = express.Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.use(requireCustomer);
router.get("/", cartController.getCart);
router.put("/", cartController.saveCart);

module.exports = router;
