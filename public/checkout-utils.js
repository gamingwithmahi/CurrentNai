"use strict";
(function(root){
  function normalizeDeliveryZone(district){
    const value=String(district||"").trim().toLowerCase();
    if(!value)return null;
    if(value==="dhaka")return "dhaka";
    if(value==="chattogram")return "chattogram";
    return "rest";
  }
  function calculateCheckoutEstimate(items,deliveryFee){
    if(!Array.isArray(items)||!Number.isSafeInteger(deliveryFee)||deliveryFee<0)return null;
    let subtotal=0,itemCount=0;
    for(const item of items){
      const price=Number(item&&item.price),quantity=Number(item&&item.qty);
      if(!Number.isSafeInteger(price)||price<0||!Number.isSafeInteger(quantity)||quantity<1||quantity>10)return null;
      subtotal+=price*quantity;itemCount+=quantity;
      if(!Number.isSafeInteger(subtotal)||!Number.isSafeInteger(itemCount))return null;
    }
    return {subtotal,deliveryFee,total:subtotal+deliveryFee,itemCount};
  }
  const api={normalizeDeliveryZone,calculateCheckoutEstimate};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.CurrentNaiCheckoutUtils=api;
})(typeof window!=="undefined"?window:globalThis);
