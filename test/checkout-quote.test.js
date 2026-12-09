"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  normalizeQuoteItems, calculateCouponDiscount, calculateBundleDiscount, calculateQuoteTotals
} = require("../lib/checkout-quote");

test("normalizes quote items and combines duplicate product rows safely", () => {
  const result = normalizeQuoteItems([{ productId: 4, quantity: 2 }, { productId: "4", quantity: 3 }]);
  assert.equal(result.error, undefined);
  assert.equal(result.quantities.get(4), 5);
});

test("rejects invalid, oversized and excessive cart quantities", () => {
  assert.ok(normalizeQuoteItems([]).error);
  assert.ok(normalizeQuoteItems([{ productId: 0, quantity: 1 }]).error);
  assert.ok(normalizeQuoteItems([{ productId: 4, quantity: 0 }]).error);
  assert.ok(normalizeQuoteItems([{ productId: 4, quantity: 6 }, { productId: 4, quantity: 5 }]).error);
});

test("calculates fixed and percentage coupons with configured caps", () => {
  assert.equal(calculateCouponDiscount(5000, { discount_type: "percent", discount_value: 10, max_discount_bdt: 300 }), 300);
  assert.equal(calculateCouponDiscount(5000, { discount_type: "fixed", discount_value: 700, max_discount_bdt: null }), 700);
  assert.equal(calculateCouponDiscount(500, { discount_type: "fixed", discount_value: 900, max_discount_bdt: null }), 500);
});

test("applies the largest eligible bundle discount only", () => {
  const quantities = new Map([[1, 2], [2, 1]]);
  const bundles = [
    { discount_bdt: 100, items: [{ product_id: 1, quantity: 1 }, { product_id: 2, quantity: 1 }] },
    { discount_bdt: 250, items: [{ product_id: 1, quantity: 2 }, { product_id: 2, quantity: 1 }] },
    { discount_bdt: 999, items: [{ product_id: 9, quantity: 1 }] }
  ];
  assert.equal(calculateBundleDiscount(quantities, bundles), 250);
});

test("combines coupon and bundle discounts without exceeding subtotal", () => {
  assert.deepEqual(calculateQuoteTotals(1000, 80, 700, 500), {
    subtotal: 1000, deliveryFee: 80, couponDiscount: 700, bundleDiscount: 500, discount: 1000, total: 80
  });
  assert.equal(calculateQuoteTotals(1000, -1, 0, 0), null);
  assert.equal(calculateQuoteTotals(Number.MAX_SAFE_INTEGER, 1, 0, 0), null);
});
