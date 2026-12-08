"use strict";
const extraMessage=(id,message)=>{const el=document.getElementById(id);if(el)el.textContent=message;};
const extraEsc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showStorePanel(id){
 ["ordersPanel","productsPanel","deliveryPanel","couponsPanel","promotionsPanel"].forEach(name=>{const el=document.getElementById(name);if(el)el.hidden=name!==id;});
 if(id==="deliveryPanel")loadStoreDelivery();
 if(id==="couponsPanel")loadStoreCoupons();
 if(id==="promotionsPanel")loadStorePromotions();
 if(id==="productsPanel"&&typeof loadProducts==="function")loadProducts();
}
document.getElementById("showDelivery")?.addEventListener("click",()=>showStorePanel("deliveryPanel"));
document.getElementById("showCoupons")?.addEventListener("click",()=>showStorePanel("couponsPanel"));
document.getElementById("showPromotions")?.addEventListener("click",()=>showStorePanel("promotionsPanel"));
document.querySelectorAll("[data-back-orders]").forEach(b=>b.addEventListener("click",()=>showStorePanel("ordersPanel")));
async function loadStoreDelivery(){
 try{const data=await api("/api/admin/delivery-settings");for(const row of data.zones){const input=document.getElementById("deliveryForm").elements[row.zone];if(input)input.value=row.fee_bdt;}}
 catch(error){extraMessage("deliveryMessage",error.message);}
}
document.getElementById("deliveryForm")?.addEventListener("submit",async event=>{
 event.preventDefault();const form=event.currentTarget;
 try{for(const zone of ["dhaka","chattogram","rest"])await api("/api/admin/delivery-settings/"+zone,{method:"PATCH",body:JSON.stringify({fee_bdt:Number(form.elements[zone].value)})});extraMessage("deliveryMessage","Delivery charges saved successfully.");}
 catch(error){extraMessage("deliveryMessage",error.message);}
});
async function loadStoreCoupons(){
 try{const data=await api("/api/admin/coupons");document.getElementById("couponList").innerHTML=data.coupons.length?data.coupons.map(c=>'<div class="management-item"><div><b>'+extraEsc(c.code)+'</b><small>'+(c.discount_type==="percent"?c.discount_value+"%":"৳ "+Number(c.discount_value).toLocaleString("en-BD"))+' · Used '+c.uses_count+(c.max_uses?" / "+c.max_uses:"")+' · '+(c.is_active?"Active":"Inactive")+'</small></div><button data-coupon-id="'+c.id+'" data-active="'+(!c.is_active)+'">'+(c.is_active?"Disable":"Enable")+'</button></div>').join(""):'<div class="empty">No coupons created yet.</div>';}
 catch(error){document.getElementById("couponList").textContent=error.message;}
}
document.getElementById("couponForm")?.addEventListener("submit",async event=>{
 event.preventDefault();const form=event.currentTarget,data=new FormData(form),asIso=value=>value?new Date(value).toISOString():null;
 const payload={code:data.get("code"),discount_type:data.get("discount_type"),discount_value:Number(data.get("discount_value")),min_order_bdt:Number(data.get("min_order_bdt")||0),max_discount_bdt:data.get("max_discount_bdt")||null,max_uses:data.get("max_uses")||null,max_uses_per_customer:Number(data.get("max_uses_per_customer")||1),starts_at:asIso(data.get("starts_at")),ends_at:asIso(data.get("ends_at")),is_active:data.get("is_active")==="on"};
 try{await api("/api/admin/coupons",{method:"POST",body:JSON.stringify(payload)});form.reset();form.elements.max_uses_per_customer.value=1;form.elements.is_active.checked=true;extraMessage("couponMessage","Coupon created.");await loadStoreCoupons();}
 catch(error){extraMessage("couponMessage",error.message);}
});
document.getElementById("couponList")?.addEventListener("click",async event=>{
 const button=event.target.closest("[data-coupon-id]");if(!button)return;
 try{await api("/api/admin/coupons/"+button.dataset.couponId,{method:"PATCH",body:JSON.stringify({is_active:button.dataset.active==="true"})});await loadStoreCoupons();}
 catch(error){extraMessage("couponMessage",error.message);}
});
async function loadStorePromotions(){
 try{const data=await api("/api/admin/promotions");document.getElementById("promotionList").innerHTML=data.promotions.length?data.promotions.map(p=>'<div class="management-item"><div><b>'+extraEsc(p.title)+'</b><small>'+(p.is_active?"Active":"Inactive")+' · Priority '+p.priority+'</small></div><button data-promo-id="'+p.id+'" data-active="'+(!p.is_active)+'">'+(p.is_active?"Disable":"Enable")+'</button></div>').join(""):'<div class="empty">No promotion campaigns created.</div>';}
 catch(error){document.getElementById("promotionList").textContent=error.message;}
}
document.getElementById("promotionForm")?.addEventListener("submit",async event=>{
 event.preventDefault();const form=event.currentTarget,data=new FormData(form),asIso=value=>value?new Date(value).toISOString():null;
 const payload={title:data.get("title"),body:data.get("body"),image_url:data.get("image_url"),cta_label:data.get("cta_label"),cta_url:data.get("cta_url"),starts_at:asIso(data.get("starts_at")),ends_at:asIso(data.get("ends_at")),priority:Number(data.get("priority")||0),is_active:data.get("is_active")==="on"};
 try{await api("/api/admin/promotions",{method:"POST",body:JSON.stringify(payload)});form.reset();extraMessage("promotionMessage","Promotion campaign saved.");await loadStorePromotions();}
 catch(error){extraMessage("promotionMessage",error.message);}
});
document.getElementById("promotionList")?.addEventListener("click",async event=>{
 const button=event.target.closest("[data-promo-id]");if(!button)return;
 try{const data=await api("/api/admin/promotions"),item=data.promotions.find(p=>String(p.id)===button.dataset.promoId);if(!item)return;await api("/api/admin/promotions/"+item.id,{method:"PATCH",body:JSON.stringify({...item,is_active:button.dataset.active==="true"})});await loadStorePromotions();}
 catch(error){extraMessage("promotionMessage",error.message);}
});
document.getElementById("productImageFile")?.addEventListener("change",async event=>{
 const file=event.target.files&&event.target.files[0];if(!file)return;
 try{
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024)throw new Error("Choose a JPG, PNG or WebP image up to 5 MB.");
  extraMessage("productMessage","Preparing secure image upload…");
  const signed=await api("/api/admin/uploads/presign",{method:"POST",body:JSON.stringify({content_type:file.type,size:file.size})});
  const response=await fetch(signed.uploadUrl,{method:"PUT",headers:signed.headers,body:file});
  if(!response.ok)throw new Error("Image upload failed. Please retry.");
  document.querySelector('#productForm [name="image_url"]').value=signed.publicUrl;
  extraMessage("productMessage","Image uploaded. Save the product to publish its image.");
 }catch(error){extraMessage("productMessage",error.message);event.target.value="";}
});
