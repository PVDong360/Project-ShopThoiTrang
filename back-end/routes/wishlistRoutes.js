const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/wishlistController");
const { protect } = require("../middleware/Authmiddleware");

router.get   ("/wishlist",              protect, ctrl.getWishlist);
router.get   ("/wishlist/ids",          protect, ctrl.getWishlistIds);
router.post  ("/wishlist/:productId",   protect, ctrl.toggleWishlist);

module.exports = router;