"use strict";

function normalizeQuoteItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) return { error: "Cart must contain between 1 and 20 items." };
  const quantities = new Map();
  for (const item of items) {
    const productId = Number(item && item.productId);
    const quantity = Number(item && item.quantity);
    if (!Number.isSafeInteger(productId) || productId < 1 || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
      return { error: "One or more cart items are invalid." };
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    if (quantities.get(productId) > 10) return { error: "Maximum quantity per product is 10." };
  }
  return { quantities };
}

function calculateCouponDiscount(subtotal, coupon) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0 || !coupon) return 0;
  let discount = coupon.discount_type === "percent"
    ? Math.floor(subtotal * Number(coupon.discount_value) / 100)
    : Number(coupon.discount_value);
  if (!Number.isSafeInteger(discount) || discount < 0) return 0;
  if (coupon.max_discount_bdt !== null && coupon.max_discount_bdt !== undefined) {
    const cap = Number(coupon.max_discount_bdt);
    if (!Number.isSafeInteger(cap) || cap < 0) return 0;
    discount = Math.min(discount, cap);
  }
  return Math.min(subtotal, discount);
}

function calculateBundleDiscount(quantities, bundles) {
  let best = 0;
  for (const bundle of Array.isArray(bundles) ? bundles : []) {
    const items = Array.isArray(bundle.items) ? bundle.items : [];
    if (!items.length) continue;
    const eligible = items.every(item => {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      return Number.isSafeInteger(productId) && productId > 0 &&
        Number.isSafeInteger(quantity) && quantity > 0 &&
        (quantities.get(productId) || 0) >= quantity;
    });
    const discount = Number(bundle.discount_bdt);
    if (eligible && Number.isSafeInteger(discount) && discount > best) best = discount;
  }
  return best;
}

function calculateQuoteTotals(subtotal, deliveryFee, couponDiscount, bundleDiscount) {
  for (const value of [subtotal, deliveryFee, couponDiscount, bundleDiscount]) {
    if (!Number.isSafeInteger(value) || value < 0) return null;
  }
  const discount = Math.min(subtotal, couponDiscount + bundleDiscount);
  const total = subtotal + deliveryFee - discount;
  if (!Number.isSafeInteger(total) || total < 1) return null;
  return { subtotal, deliveryFee, couponDiscount, bundleDiscount, discount, total };
}

module.exports = { normalizeQuoteItems, calculateCouponDiscount, calculateBundleDiscount, calculateQuoteTotals };
