"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeBdPhone, normalizeZone, normalizeBangladeshDistrict, deliveryZoneForDistrict, safeText, validateCoupon, validateProductInput } = require("../server");

const validProduct = () => ({
  sku: "CN-PHONE-001",
  slug: "premium-phone",
  name: "Premium Phone",
  description: "Verified product details",
  category: "phones",
  price_bdt: 25000,
  compare_at_price_bdt: 28000,
  image_url: "https://cdn.example.com/phone.webp",
  stock_quantity: 5,
  specifications: { Display: "6.7 inch", Battery: "5000 mAh" },
  variants: [{ name: "Color", options: ["Black", "Silver"] }],
  model_3d_url: "https://cdn.example.com/phone.glb",
  video_url: "https://cdn.example.com/unboxing.mp4",
  warranty_months: 12,
  is_published: false
});

test("normalizes Bangladesh phone numbers and rejects invalid values", () => {
  assert.equal(normalizeBdPhone("+8801712345678"), "01712345678");
  assert.equal(normalizeBdPhone("880 1712-345678"), "01712345678");
  for (const value of ["0212345678", "0171234567", "not-a-number", ""]) {
    assert.equal(normalizeBdPhone(value), null);
  }
});

test("normalizes only the three configured delivery zones", () => {
  assert.equal(normalizeZone(" DHAKA "), "dhaka");
  assert.equal(normalizeZone("Chattogram"), "chattogram");
  assert.equal(normalizeZone("rest"), "rest");
  assert.equal(normalizeZone("Sylhet"), null);
  assert.equal(normalizeZone(""), null);
});


test("accepts only canonical Bangladesh districts and derives delivery zones server-side", () => {
  const districts = ["Bagerhat","Bandarban","Barguna","Barishal","Bhola","Bogura","Brahmanbaria","Chandpur","Chapainawabganj","Chattogram","Chuadanga","Cox's Bazar","Cumilla","Dhaka","Dinajpur","Faridpur","Feni","Gaibandha","Gazipur","Gopalganj","Habiganj","Jamalpur","Jashore","Jhalokati","Jhenaidah","Joypurhat","Khagrachhari","Khulna","Kishoreganj","Kurigram","Kushtia","Lakshmipur","Lalmonirhat","Madaripur","Magura","Manikganj","Meherpur","Moulvibazar","Munshiganj","Mymensingh","Naogaon","Narail","Narayanganj","Narsingdi","Natore","Netrokona","Nilphamari","Noakhali","Pabna","Panchagarh","Patuakhali","Pirojpur","Rajbari","Rajshahi","Rangamati","Rangpur","Satkhira","Shariatpur","Sherpur","Sirajganj","Sunamganj","Sylhet","Tangail","Thakurgaon"];
  assert.equal(districts.length, 64);
  for (const district of districts) assert.equal(normalizeBangladeshDistrict(district.toUpperCase()), district);
  assert.equal(normalizeBangladeshDistrict(" Dhaka "), "Dhaka");
  assert.equal(normalizeBangladeshDistrict("not a district"), null);
  assert.equal(normalizeBangladeshDistrict(null), null);
  assert.equal(deliveryZoneForDistrict("Dhaka"), "dhaka");
  assert.equal(deliveryZoneForDistrict("Chattogram"), "chattogram");
  for (const district of ["Sylhet", "Rajshahi", "Khulna", "Cox's Bazar"]) {
    assert.equal(deliveryZoneForDistrict(district), "rest");
  }
  assert.equal(deliveryZoneForDistrict("not a district"), null);
});

test("safeText trims and caps untrusted text", () => {
  assert.equal(safeText("  CurrentNai  ", 20), "CurrentNai");
  assert.equal(safeText("abcdef", 3), "abc");
  assert.equal(safeText({ text: "no" }, 20), "");
});

test("accepts a valid unpublished product without changing its supplied state", () => {
  const result = validateProductInput(validProduct());
  assert.equal(result.error, undefined);
  assert.equal(result.fields.sku, "CN-PHONE-001");
  assert.equal(result.fields.price_bdt, 25000);
  assert.equal(result.fields.is_published, false);
  assert.deepEqual(result.fields.variants, [{ name: "Color", options: ["Black", "Silver"] }]);
});

test("rejects invalid SKU, slug, category and product name", () => {
  for (const [key, value] of [
    ["sku", "bad sku"], ["slug", "../admin"], ["category", "<script>"], ["name", " "]
  ]) {
    assert.ok(validateProductInput({ ...validProduct(), [key]: value }).error, key);
  }
});

test("rejects unsafe prices, stock and comparison price", () => {
  for (const [key, value] of [
    ["price_bdt", 0], ["price_bdt", 1.5], ["price_bdt", 100000001],
    ["stock_quantity", -1], ["stock_quantity", 1000001],
    ["compare_at_price_bdt", 24999]
  ]) {
    assert.ok(validateProductInput({ ...validProduct(), [key]: value }).error, key);
  }
});

test("requires HTTPS product images and valid 3D model URLs", () => {
  assert.ok(validateProductInput({ ...validProduct(), image_url: "javascript:alert(1)" }).error);
  assert.ok(validateProductInput({ ...validProduct(), model_3d_url: "https://cdn.example.com/model.obj" }).error);
  assert.ok(validateProductInput({ ...validProduct(), video_url: "http://cdn.example.com/video.mp4" }).error);
});

test("validates specification and variant structures", () => {
  assert.ok(validateProductInput({ ...validProduct(), specifications: "not-json" }).error);
  assert.ok(validateProductInput({ ...validProduct(), specifications: Object.fromEntries(Array.from({length:31},(_,i)=>["s"+i,"x"])) }).error);
  assert.ok(validateProductInput({ ...validProduct(), variants: [{ name: "Color", options: ["Black", 5] }] }).error);
  assert.ok(validateProductInput({ ...validProduct(), variants: Array(21).fill({name:"Color",options:["Black"]}) }).error);
});

test("partial product updates validate only fields provided", () => {
  assert.deepEqual(validateProductInput({ stock_quantity: 0 }, true).fields, { stock_quantity: 0 });
  assert.ok(validateProductInput({ stock_quantity: -1 }, true).error);
  assert.deepEqual(validateProductInput({ is_active: false }, true).fields, { is_active: false });
});

test("validates coupon percentage, fixed value, dates and limits", () => {
  const percent = validateCoupon({
    code: "KIKI10", discount_type: "percent", discount_value: 10,
    min_order_bdt: 1000, max_discount_bdt: 500, max_uses: 100,
    max_uses_per_customer: 1, starts_at: "2026-12-01T00:00",
    ends_at: "2026-12-31T23:59"
  });
  assert.equal(percent.error, undefined);
  assert.equal(percent.fields.code, "KIKI10");
  assert.equal(validateCoupon({ code: "KIKI", discount_type: "percent", discount_value: 101 }).error !== undefined, true);
  assert.ok(validateCoupon({ code: "AB", discount_type: "fixed", discount_value: 100 }).error);
  assert.ok(validateCoupon({ code: "KIKI10", discount_type: "fixed", discount_value: 100, starts_at: "bad-date" }).error);
  assert.ok(validateCoupon({ code: "KIKI10", discount_type: "fixed", discount_value: 100, starts_at: "2026-12-31", ends_at: "2026-12-01" }).error);
});
