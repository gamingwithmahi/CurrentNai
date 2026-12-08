"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {normalizeDeliveryZone,calculateCheckoutEstimate}=require("../public/checkout-utils");

test("maps Bangladesh districts to configured delivery fee zones",()=>{
 assert.equal(normalizeDeliveryZone("Dhaka"),"dhaka");
 assert.equal(normalizeDeliveryZone("Chattogram"),"chattogram");
 for(const district of ["Sylhet","Rajshahi","Khulna","Cox's Bazar","Bandarban","Rangpur"])assert.equal(normalizeDeliveryZone(district),"rest");
 assert.equal(normalizeDeliveryZone(""),null);
});
test("calculates a safe cart and delivery estimate",()=>{
 assert.deepEqual(calculateCheckoutEstimate([{price:2490,qty:2},{price:1890,qty:1}],80),{subtotal:6870,deliveryFee:80,total:6950,itemCount:3});
});
test("rejects incomplete or unsafe checkout estimates",()=>{
 assert.equal(calculateCheckoutEstimate([],null),null);
 assert.equal(calculateCheckoutEstimate([{price:100,qty:0}],60),null);
 assert.equal(calculateCheckoutEstimate([{price:-1,qty:1}],60),null);
 assert.equal(calculateCheckoutEstimate([{price:100,qty:1}],-1),null);
});
