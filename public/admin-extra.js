"use strict";
const extraMessage=(id,message)=>{const el=document.getElementById(id);if(el)el.textContent=message;};
const extraEsc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showStorePanel(id){
 ["ordersPanel","productsPanel","deliveryPanel","couponsPanel","promotionsPanel","supportPanel","reviewsPanel","businessPanel","faqsPanel","articlesPanel","tradeInsPanel","warrantyPanel","priceAlertsPanel","bundlesPanel","customersPanel"].forEach(name=>{const el=document.getElementById(name);if(el)el.hidden=name!==id;});
 if(id==="deliveryPanel")loadStoreDelivery();
 if(id==="couponsPanel")loadStoreCoupons();
 if(id==="promotionsPanel")loadStorePromotions();
 if(id==="productsPanel"&&typeof loadProducts==="function")loadProducts();
 if(id==="supportPanel")loadSupportRequests();
 if(id==="reviewsPanel")loadAdminReviews();
 if(id==="businessPanel")loadBusinessLeads();
 if(id==="faqsPanel")loadAdminFaqs();
 if(id==="articlesPanel")loadAdminArticles();
 if(id==="tradeInsPanel")loadAdminTradeIns();
 if(id==="warrantyPanel")loadAdminWarranty();
 if(id==="priceAlertsPanel")loadAdminPriceAlerts();
 if(id==="bundlesPanel")loadAdminBundles();
 if(id==="customersPanel"){loadAdminCustomers();loadLoyaltySettings();}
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


document.getElementById("showSupport")?.addEventListener("click",()=>showStorePanel("supportPanel"));
document.getElementById("showReviews")?.addEventListener("click",()=>showStorePanel("reviewsPanel"));
document.getElementById("showBusiness")?.addEventListener("click",()=>showStorePanel("businessPanel"));
document.getElementById("refreshSupport")?.addEventListener("click",loadSupportRequests);
document.getElementById("refreshReviews")?.addEventListener("click",loadAdminReviews);
document.getElementById("refreshBusiness")?.addEventListener("click",loadBusinessLeads);
async function loadSupportRequests(){
 const box=document.getElementById("supportList");if(!box)return;box.textContent="Loading…";
 try{const d=await api("/api/admin/support-requests");box.innerHTML=d.requests.length?d.requests.map(x=>'<article class="management-item"><div><b>#'+x.id+' · '+extraEsc(x.request_type.toUpperCase())+' · '+extraEsc(x.customer_name)+'</b><small>'+extraEsc(x.phone)+' · '+extraEsc(x.email)+' · '+extraEsc(x.order_number)+' · '+extraEsc(x.product_name)+' · '+new Date(x.created_at).toLocaleString()+'</small><p>'+extraEsc(x.subject)+'<br>'+extraEsc(x.message)+'</p><small>Admin note: '+extraEsc(x.admin_note)+'</small></div><div><select data-support-status="'+x.id+'">'+["open","in_review","waiting_customer","approved","rejected","resolved","closed"].map(v=>'<option value="'+v+'" '+(v===x.status?"selected":"")+'>'+v.replaceAll("_"," ")+'</option>').join("")+'</select><button data-support-save="'+x.id+'">Update</button></div></article>').join(""):'<div class="empty">No customer requests yet.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("supportList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-support-save]");if(!b)return;const id=b.dataset.supportSave,status=document.querySelector('[data-support-status="'+id+'"]').value;
 const note=prompt("Internal note (optional):")||"";
 try{await api("/api/admin/support-requests/"+id,{method:"PATCH",body:JSON.stringify({status,admin_note:note})});await loadSupportRequests();}
 catch(error){alert(error.message);}
});
async function loadAdminReviews(){
 const box=document.getElementById("adminReviewList");if(!box)return;box.textContent="Loading…";
 try{const d=await api("/api/admin/reviews");box.innerHTML=d.reviews.length?d.reviews.map(x=>'<article class="management-item"><div><b>'+extraEsc(x.customer_name)+' · '+x.rating+'/5</b><small>'+extraEsc(x.phone)+' · '+new Date(x.created_at).toLocaleString()+' · '+(x.verified_purchase?"Verified purchase":"Not verified")+'</small><p>'+extraEsc(x.review_text)+'</p></div><button data-review-id="'+x.id+'" data-publish="'+(!x.is_published)+'">'+(x.is_published?"Unpublish":"Approve & publish")+'</button></article>').join(""):'<div class="empty">No reviews submitted yet.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("adminReviewList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-review-id]");if(!b)return;
 try{await api("/api/admin/reviews/"+b.dataset.reviewId,{method:"PATCH",body:JSON.stringify({is_published:b.dataset.publish==="true"})});await loadAdminReviews();}
 catch(error){alert(error.message);}
});
async function loadBusinessLeads(){
 const box=document.getElementById("businessList");if(!box)return;box.textContent="Loading…";
 try{const d=await api("/api/admin/business-leads");box.innerHTML=d.leads.length?d.leads.map(x=>'<article class="management-item"><div><b>#'+x.id+' · '+extraEsc(x.lead_type.toUpperCase())+' · '+extraEsc(x.name)+'</b><small>'+extraEsc(x.phone)+' · '+extraEsc(x.email)+' · '+extraEsc(x.organization)+' · '+new Date(x.created_at).toLocaleString()+'</small><p>'+extraEsc(x.details)+'</p></div><div><select data-lead-status="'+x.id+'">'+["new","reviewing","contacted","accepted","rejected","closed"].map(v=>'<option value="'+v+'" '+(v===x.status?"selected":"")+'>'+v+'</option>').join("")+'</select><button data-lead-save="'+x.id+'">Update</button></div></article>').join(""):'<div class="empty">No business applications yet.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("businessList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-lead-save]");if(!b)return;const id=b.dataset.leadSave,status=document.querySelector('[data-lead-status="'+id+'"]').value;
 try{await api("/api/admin/business-leads/"+id,{method:"PATCH",body:JSON.stringify({status,admin_note:""})});await loadBusinessLeads();}
 catch(error){alert(error.message);}
});


document.getElementById("showFaqs")?.addEventListener("click",()=>showStorePanel("faqsPanel"));
document.getElementById("showArticles")?.addEventListener("click",()=>showStorePanel("articlesPanel"));
async function loadAdminFaqs(){
 const box=document.getElementById("faqAdminList");if(!box)return;
 try{const d=await api("/api/admin/faqs");box.innerHTML=d.faqs.length?d.faqs.map(f=>'<article class="management-item"><div><b>'+extraEsc(f.question)+'</b><small>'+extraEsc(f.category)+' · '+(f.is_published?"Published":"Draft")+'</small><p>'+extraEsc(f.answer)+'</p></div><button data-faq-id="'+f.id+'" data-publish="'+(!f.is_published)+'">'+(f.is_published?"Unpublish":"Publish")+'</button></article>').join(""):'<div class="empty">No FAQs added.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("faqAdminForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const f=e.currentTarget,d=new FormData(f);
 try{await api("/api/admin/faqs",{method:"POST",body:JSON.stringify({category:d.get("category"),sort_order:Number(d.get("sort_order")),question:d.get("question"),answer:d.get("answer"),is_published:d.get("is_published")==="on"})});f.reset();extraMessage("faqAdminMessage","FAQ saved.");await loadAdminFaqs();}
 catch(err){extraMessage("faqAdminMessage",err.message);}
});
document.getElementById("faqAdminList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-faq-id]");if(!b)return;
 try{const d=await api("/api/admin/faqs"),f=d.faqs.find(x=>String(x.id)===b.dataset.faqId);if(!f)return;await api("/api/admin/faqs/"+f.id,{method:"PATCH",body:JSON.stringify({...f,is_published:b.dataset.publish==="true"})});await loadAdminFaqs();}
 catch(err){extraMessage("faqAdminMessage",err.message);}
});
async function loadAdminArticles(){
 const box=document.getElementById("articleAdminList");if(!box)return;
 try{const d=await api("/api/admin/articles");box.innerHTML=d.articles.length?d.articles.map(a=>'<article class="management-item"><div><b>'+extraEsc(a.title)+'</b><small>/'+extraEsc(a.slug)+' · '+(a.is_published?"Published":"Draft")+'</small><p>'+extraEsc(a.excerpt)+'</p></div><button data-article-id="'+a.id+'" data-publish="'+(!a.is_published)+'">'+(a.is_published?"Unpublish":"Publish")+'</button></article>').join(""):'<div class="empty">No articles created.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("articleAdminForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const f=e.currentTarget,d=new FormData(f);
 try{await api("/api/admin/articles",{method:"POST",body:JSON.stringify({slug:d.get("slug"),title:d.get("title"),author_name:d.get("author_name"),cover_image_url:d.get("cover_image_url"),excerpt:d.get("excerpt"),content:d.get("content"),is_published:d.get("is_published")==="on"})});f.reset();extraMessage("articleAdminMessage","Article saved.");await loadAdminArticles();}
 catch(err){extraMessage("articleAdminMessage",err.message);}
});
document.getElementById("articleAdminList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-article-id]");if(!b)return;
 try{const d=await api("/api/admin/articles"),a=d.articles.find(x=>String(x.id)===b.dataset.articleId);if(!a)return;await api("/api/admin/articles/"+a.id,{method:"PATCH",body:JSON.stringify({...a,is_published:b.dataset.publish==="true"})});await loadAdminArticles();}
 catch(err){extraMessage("articleAdminMessage",err.message);}
});


document.getElementById("showTradeIns")?.addEventListener("click",()=>showStorePanel("tradeInsPanel"));
document.getElementById("showWarranty")?.addEventListener("click",()=>showStorePanel("warrantyPanel"));
document.getElementById("refreshTradeIns")?.addEventListener("click",loadAdminTradeIns);
async function loadAdminTradeIns(){
 const box=document.getElementById("tradeInAdminList");if(!box)return;
 try{const d=await api("/api/admin/trade-in-requests");box.innerHTML=d.requests.length?d.requests.map(x=>'<article class="management-item"><div><b>#'+x.id+' · '+extraEsc(x.brand)+' '+extraEsc(x.model)+' · '+extraEsc(x.customer_name)+'</b><small>'+extraEsc(x.phone)+' · '+extraEsc(x.email)+' · '+extraEsc(x.condition_grade)+' · '+new Date(x.created_at).toLocaleString()+'</small><p>'+extraEsc(x.accessories)+'<br>'+extraEsc(x.notes)+'</p><small>Current quote: '+(x.estimated_value_bdt==null?"Not set":"৳ "+Number(x.estimated_value_bdt).toLocaleString("en-BD"))+'</small></div><div><select data-trade-status="'+x.id+'">'+["new","reviewing","quote_sent","accepted","rejected","completed"].map(v=>'<option value="'+v+'" '+(v===x.status?"selected":"")+'>'+v.replaceAll("_"," ")+'</option>').join("")+'</select><input data-trade-quote="'+x.id+'" type="number" min="0" placeholder="Quote BDT" value="'+(x.estimated_value_bdt??"")+'"><button data-trade-save="'+x.id+'">Update</button></div></article>').join(""):'<div class="empty">No trade-in requests yet.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("tradeInAdminList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-trade-save]");if(!b)return;const id=b.dataset.tradeSave,status=document.querySelector('[data-trade-status="'+id+'"]').value,quote=document.querySelector('[data-trade-quote="'+id+'"]').value;
 try{await api("/api/admin/trade-in-requests/"+id,{method:"PATCH",body:JSON.stringify({status,estimated_value_bdt:quote===""?null:Number(quote),admin_note:""})});await loadAdminTradeIns();}
 catch(err){alert(err.message);}
});
async function loadAdminWarranty(){
 const box=document.getElementById("warrantyAdminList");if(!box)return;
 try{const d=await api("/api/admin/warranty-registry");box.innerHTML=d.records.length?d.records.map(x=>'<article class="management-item"><div><b>'+extraEsc(x.product_name||"Product")+' · '+extraEsc(x.serial_number)+'</b><small>'+extraEsc(x.customer_phone)+' · '+extraEsc(x.warranty_start)+' to '+extraEsc(x.warranty_end)+' · '+extraEsc(x.service_center)+'</small></div></article>').join(""):'<div class="empty">No warranty records registered.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("warrantyAdminForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const f=e.currentTarget,d=new FormData(f);
 try{await api("/api/admin/warranty-registry",{method:"POST",body:JSON.stringify({product_id:d.get("product_id")||null,serial_number:d.get("serial_number"),customer_phone:d.get("customer_phone"),warranty_start:d.get("warranty_start"),warranty_end:d.get("warranty_end"),service_center:d.get("service_center"),notes:d.get("notes")})});f.reset();extraMessage("warrantyAdminMessage","Warranty record registered.");await loadAdminWarranty();}
 catch(err){extraMessage("warrantyAdminMessage",err.message);}
});

document.getElementById("showPriceAlerts")?.addEventListener("click",()=>showStorePanel("priceAlertsPanel"));
document.getElementById("refreshPriceAlerts")?.addEventListener("click",loadAdminPriceAlerts);
async function loadAdminPriceAlerts(){
 const box=document.getElementById("priceAlertAdminList");if(!box)return;
 try{const d=await api("/api/admin/price-alerts");box.innerHTML=d.alerts.length?d.alerts.map(a=>'<article class="management-item"><div><b>'+extraEsc(a.product_name)+' · ৳ '+Number(a.price_bdt).toLocaleString("en-BD")+'</b><small>'+extraEsc(a.phone)+' · '+extraEsc(a.email)+' · target '+(a.target_price_bdt==null?"Any":"৳ "+Number(a.target_price_bdt).toLocaleString("en-BD"))+' · SMS consent '+(a.consent_sms?"Yes":"No")+' · Email consent '+(a.consent_email?"Yes":"No")+'</small><small>Status: '+extraEsc(a.status)+'</small></div><button data-price-alert="'+a.id+'" data-status="'+(a.status==="active"?"notified":"active")+'">'+(a.status==="active"?"Mark notified":"Re-activate")+'</button></article>').join(""):'<div class="empty">No price alert requests yet.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("priceAlertAdminList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-price-alert]");if(!b)return;
 if(b.dataset.status==="notified"&&!confirm("Have you actually sent the requested notification?"))return;
 try{await api("/api/admin/price-alerts/"+b.dataset.priceAlert,{method:"PATCH",body:JSON.stringify({status:b.dataset.status})});await loadAdminPriceAlerts();}
 catch(err){alert(err.message);}
});

document.getElementById("showBundles")?.addEventListener("click",()=>showStorePanel("bundlesPanel"));
async function loadAdminBundles(){
 const box=document.getElementById("bundleAdminList");if(!box)return;
 try{const d=await api("/api/admin/bundles");box.innerHTML=d.bundles.length?d.bundles.map(b=>'<article class="management-item"><div><b>'+extraEsc(b.title)+'</b><small>/'+extraEsc(b.slug)+' · Products '+(b.product_ids||[]).join(", ")+' · Discount ৳ '+Number(b.discount_bdt).toLocaleString("en-BD")+' · '+(b.is_published?"Published":"Draft")+'</small></div><button data-bundle-id="'+b.id+'" data-publish="'+(!b.is_published)+'">'+(b.is_published?"Unpublish":"Publish")+'</button></article>').join(""):'<div class="empty">No bundles created.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("bundleAdminForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const f=e.currentTarget,d=new FormData(f),ids=String(d.get("product_ids")||"").split(",").map(v=>Number(v.trim())).filter(Boolean);
 try{await api("/api/admin/bundles",{method:"POST",body:JSON.stringify({slug:d.get("slug"),title:d.get("title"),description:d.get("description"),discount_bdt:Number(d.get("discount_bdt")),product_ids:ids,is_published:d.get("is_published")==="on"})});f.reset();extraMessage("bundleAdminMessage","Bundle saved.");await loadAdminBundles();}
 catch(err){extraMessage("bundleAdminMessage",err.message);}
});
document.getElementById("bundleAdminList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-bundle-id]");if(!b)return;
 try{await api("/api/admin/bundles/"+b.dataset.bundleId,{method:"PATCH",body:JSON.stringify({is_published:b.dataset.publish==="true"})});await loadAdminBundles();}
 catch(err){extraMessage("bundleAdminMessage",err.message);}
});

document.getElementById("showCustomers")?.addEventListener("click",()=>showStorePanel("customersPanel"));
document.getElementById("refreshCustomers")?.addEventListener("click",loadAdminCustomers);
async function loadAdminCustomers(){
 const box=document.getElementById("customerAdminList");if(!box)return;
 try{const d=await api("/api/admin/customers");box.innerHTML=d.customers.length?d.customers.map(c=>'<article class="management-item"><div><b>'+extraEsc(c.full_name||"Customer")+'</b><small>'+extraEsc(c.email)+' · '+extraEsc(c.phone||"No phone")+' · '+(c.phone_verified_at?"Verified":"Not verified")+'</small><small>Account created '+new Date(c.created_at).toLocaleDateString()+'</small></div>'+(c.phone&&!c.phone_verified_at?'<button data-verify-customer="'+extraEsc(c.user_id)+'">Verify phone</button>':'')+'</article>').join(""):'<div class="empty">No customer accounts yet.</div>';}
 catch(e){box.textContent=e.message;}
}
document.getElementById("customerAdminList")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-verify-customer]");if(!b)return;
 if(!confirm("Have you checked this customer's phone number against a real order or reliable proof?"))return;
 try{await api("/api/admin/customers/"+encodeURIComponent(b.dataset.verifyCustomer)+"/verify-phone",{method:"PATCH",body:"{}"});await loadAdminCustomers();}
 catch(err){alert(err.message);}
});
async function loadLoyaltySettings(){
 const f=document.getElementById("loyaltySettingsForm");if(!f)return;
 try{const d=await api("/api/admin/loyalty-settings"),s=d.settings;f.elements.points_per_100_bdt.value=s.points_per_100_bdt;f.elements.minimum_redemption_points.value=s.minimum_redemption_points;f.elements.redemption_value_bdt.value=s.redemption_value_bdt;}
 catch(e){extraMessage("loyaltySettingsMessage",e.message);}
}
document.getElementById("loyaltySettingsForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const d=new FormData(e.currentTarget);
 try{await api("/api/admin/loyalty-settings",{method:"PATCH",body:JSON.stringify({points_per_100_bdt:Number(d.get("points_per_100_bdt")),minimum_redemption_points:Number(d.get("minimum_redemption_points")),redemption_value_bdt:Number(d.get("redemption_value_bdt"))})});extraMessage("loyaltySettingsMessage","Loyalty rules saved. Points accrue on future delivered orders with verified phone matching.");}
 catch(err){extraMessage("loyaltySettingsMessage",err.message);}
});
