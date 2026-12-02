const cartService = require("../services/cartService");

function fail(res, status, code, message) {
  return res.status(status).json({ success: false, error: { code, message } });
}

async function getCart(req, res) {
  try {
    res.json({ success: true, data: await cartService.getCart(req.user.id) });
  } catch (error) {
    console.error("Cart load failed:", error.message);
    fail(res, 503, "CART_UNAVAILABLE", "Unable to load your saved cart.");
  }
}

async function saveCart(req, res) {
  const { items, revision } = req.body ?? {};
  if (
    !items || typeof items !== "object" || Array.isArray(items) ||
    (revision !== null &&
      (typeof revision !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(revision))) ||
    Object.keys(items).length > 50 ||
    Object.entries(items).some(([id, quantity]) =>
      !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)) ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 100)
  ) {
    return fail(res, 422, "INVALID_CART", "A cart supports up to 50 products and 100 units per product.");
  }

  try {
    const data = await cartService.saveCart(req.user.id, items, revision);
    if (!data) {
      return fail(res, 409, "CART_CHANGED", "Your cart changed on another device. Review it and try again.");
    }
    return res.json({ success: true, data });
  } catch (error) {
    console.error("Cart save failed:", error.message);
    return fail(res, 503, "CART_UNAVAILABLE", "Unable to save your cart. Please try again.");
  }
}

module.exports = { getCart, saveCart };
