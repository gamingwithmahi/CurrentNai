
let cards=[...document.querySelectorAll(".product-card")];
let cart=JSON.parse(localStorage.getItem("cn-preview-cart")||"[]");
let wishes=JSON.parse(localStorage.getItem("cn-preview-wishes")||"[]");
let compared=[];
const toastEl=document.getElementById("toast");
let toastTimer;
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2200)}
function money(n){return "৳ "+Number(n).toLocaleString("en-BD")}
function priceOf(card){return Number(card.querySelector("strong").textContent.replace(/[^0-9]/g,""))}
function openModal(id){document.getElementById(id).classList.add("open")}
function closeModal(id){document.getElementById(id).classList.remove("open")}
function updateCart(){const count=cart.reduce((a,b)=>a+Math.max(0,Number(b.qty)||0),0);document.getElementById("cartCount").textContent=count;document.getElementById("drawerCount").textContent="("+count+")";document.getElementById("cartTotal").textContent=money(cart.reduce((a,b)=>a+Number(b.price)*Number(b.qty),0));document.getElementById("cartItems").innerHTML=cart.length?cart.map((p,i)=>'<div class="cart-line"><div><b>'+escapeEco(p.name)+'</b>'+(p.variantLabel?'<small>Option: '+escapeEco(p.variantLabel)+'</small>':'')+'<small>'+Number(p.qty)+' × '+money(p.price)+'</small></div><div class="cart-line-actions"><button type="button" data-qty="-1" data-index="'+i+'" aria-label="Decrease quantity">−</button><span>'+Number(p.qty)+'</span><button type="button" data-qty="1" data-index="'+i+'" aria-label="Increase quantity">+</button><button type="button" data-remove="'+i+'" aria-label="Remove '+escapeEco(p.name)+'">Remove</button></div></div>').join(""):'<p class="empty-cart">Your cart is waiting for something good.</p>';localStorage.setItem("cn-preview-cart",JSON.stringify(cart));renderCheckoutSummary()}
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("scrim").classList.add("show")}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("scrim").classList.remove("show")}
function addCart(card){const name=card.dataset.name,price=priceOf(card),productId=Number(card.dataset.productId)||null,stock=Number(card.dataset.stock);if(productId&&(!Number.isFinite(stock)||stock<1)){toast(name+" is out of stock");return;}const found=cart.find(p=>productId?Number(p.productId)===productId:!p.productId&&p.name===name);if(found){if(productId&&Number(found.qty)>=stock){toast("Only "+stock+" unit(s) are available.");return;}found.qty=Number(found.qty)+1;}else cart.push({productId,name,price,qty:1});updateCart();toast(name+" added to cart")}
function showProduct(card){
 const name=card.dataset.name,price=priceOf(card),img=card.querySelector("img").src;
 let specs={},variants=[];
 try{specs=JSON.parse(card.dataset.specs||"{}");}catch{}
 try{variants=JSON.parse(card.dataset.variants||"[]");}catch{}
 const specRows=Object.entries(specs).map(([k,v])=>'<tr><td>'+escapeEco(k)+'</td><td>'+escapeEco(v)+'</td></tr>').join("");
 const variantHtml=variants.map(v=>'<div><b>'+escapeEco(v.name)+'</b><div class="variant-row">'+v.options.map(o=>'<button type="button">'+escapeEco(o)+'</button>').join("")+'</div></div>').join("");
 const model=card.dataset.modelUrl&&/^https:\/\//i.test(card.dataset.modelUrl)&&/\.(glb|gltf)(?:[?#].*)?$/i.test(card.dataset.modelUrl)?'<model-viewer class="product-3d-viewer" src="'+escapeEco(card.dataset.modelUrl)+'" alt="'+escapeEco(name)+' interactive 3D product model" camera-controls auto-rotate ar touch-action="pan-y" shadow-intensity="1"></model-viewer>':"";
 const video=card.dataset.videoUrl&&/^https:\/\//i.test(card.dataset.videoUrl)?(/\.mp4(?:[?#].*)?$/i.test(card.dataset.videoUrl)?'<video class="product-video" controls preload="metadata" src="'+escapeEco(card.dataset.videoUrl)+'"></video>':'<p><a class="model-link" href="'+escapeEco(card.dataset.videoUrl)+'" target="_blank" rel="noopener">Watch product video ↗</a></p>'):"";
 const warranty=Number(card.dataset.warranty||0);
 document.getElementById("productModalContent").innerHTML='<div class="product-modal-content"><div><img class="modal-product-image" src="'+escapeEco(img)+'" alt="'+escapeEco(name)+'">'+model+video+'</div><div><span class="section-kicker">CURRENTNAI SELECT</span><h2>'+escapeEco(name)+'</h2><h3 style="color:var(--gold)">'+money(price)+'</h3><p>'+escapeEco(card.dataset.description||"Product information supplied by CurrentNai.")+'</p>'+variantHtml+'<table class="spec-table"><tr><td>Category</td><td>'+escapeEco(card.dataset.category)+'</td></tr><tr><td>Warranty</td><td>'+(warranty?warranty+" months":"Confirm with seller")+'</td></tr><tr><td>Availability</td><td>'+(card.dataset.stock>0?"In stock":"Out of stock")+'</td></tr>'+specRows+'</table><button class="checkout" id="modalAddCart" '+(Number(card.dataset.stock)<1?"disabled":"")+'>'+(Number(card.dataset.stock)<1?"Out of stock":"Add to cart · "+money(price))+'</button><div id="productReviewSnippets" class="review-snippet">Loading published customer reviews…</div></div></div>';
 document.getElementById("modalAddCart").addEventListener("click",()=>{addCart(card);closeModal("productModal")});
 openModal("productModal");
 if(card.dataset.productId){fetch("/api/reviews?product_id="+encodeURIComponent(card.dataset.productId),{cache:"no-store"}).then(r=>r.ok?r.json():{reviews:[]}).then(d=>{const el=document.getElementById("productReviewSnippets");if(!el)return;const rows=(d.reviews||[]).slice(0,3);el.innerHTML=rows.length?rows.map(x=>'<p><b>'+escapeEco(x.customer_name)+'</b> · '+("★".repeat(Number(x.rating)))+(x.verified_purchase?' <small>Verified purchase</small>':"")+'<br>'+escapeEco(x.review_text)+'</p>').join(""):"No published reviews for this product yet.";}).catch(()=>{});}
}
function renderCompare(){
 const selected=cards.filter(c=>compared.includes(c.dataset.name));
 if(!selected.length){document.getElementById("compareContent").textContent="Choose products using the Compare control on product cards.";return;}
 const specs=selected.map(c=>{try{return JSON.parse(c.dataset.specs||"{}");}catch{return {};}}),keys=[...new Set(specs.flatMap(x=>Object.keys(x)))];
 const rows='<tr><td>Price</td>'+selected.map(c=>'<td>'+money(priceOf(c))+'</td>').join("")+'</tr><tr><td>Category</td>'+selected.map(c=>'<td>'+escapeEco(c.dataset.category)+'</td>').join("")+'</tr>'+keys.map(k=>'<tr><td>'+escapeEco(k)+'</td>'+specs.map(x=>'<td>'+escapeEco(x[k]??"—")+'</td>').join("")+'</tr>').join("");
 document.getElementById("compareContent").innerHTML='<table class="compare-table"><tr><th>Feature</th>'+selected.map(c=>'<th>'+escapeEco(c.dataset.name)+'</th>').join("")+'</tr>'+rows+'</table><p class="demo-note">Comparison uses product specifications entered by the store. Missing specifications are shown as —.</p>';
}
function bindCardHandlers(){
 cards.forEach(card=>{
  card.querySelector(".add-cart")?.addEventListener("click",()=>addCart(card));
  card.querySelector(".heart")?.addEventListener("click",e=>{const name=card.dataset.name;e.currentTarget.classList.toggle("selected");if(e.currentTarget.classList.contains("selected")){if(!wishes.includes(name))wishes.push(name);toast("Added to wishlist")}else{wishes=wishes.filter(x=>x!==name);toast("Removed from wishlist")}localStorage.setItem("cn-preview-wishes",JSON.stringify(wishes))});
  card.querySelector(".quick-view")?.addEventListener("click",()=>showProduct(card));
  card.querySelector(".product-photo img")?.addEventListener("click",()=>showProduct(card));
  card.querySelector(".compare-add")?.addEventListener("click",()=>{if(!compared.includes(card.dataset.name)){if(compared.length>=3){toast("Compare up to 3 products");return}compared.push(card.dataset.name)}else compared=compared.filter(n=>n!==card.dataset.name);renderCompare();toast("Comparison list updated")});
 });
}
bindCardHandlers();
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(b=>b.classList.remove("active"));btn.classList.add("active");cards.forEach(c=>c.hidden=btn.dataset.filter!=="all"&&c.dataset.category!==btn.dataset.filter)}));
document.querySelectorAll("[data-category-link]").forEach(link=>link.addEventListener("click",()=>{const filter=document.querySelector('[data-filter="'+link.dataset.categoryLink+'"]');if(filter)filter.click()}));
function searchProducts(q){let count=0;cards.forEach(c=>{const match=c.dataset.name.toLowerCase().includes(q.toLowerCase())||c.textContent.toLowerCase().includes(q.toLowerCase());c.hidden=!!q&&!match;if(match)count++});document.getElementById("products").scrollIntoView({behavior:"smooth"});toast(q?(count?count+" matching product(s)":"No matching products found"):"Showing all products")}
document.getElementById("searchForm").addEventListener("submit",e=>{e.preventDefault();searchProducts(document.getElementById("searchInput").value.trim())});
document.querySelector(".cart-open").addEventListener("click",openCart);document.getElementById("closeCart").addEventListener("click",closeCart);document.getElementById("scrim").addEventListener("click",closeCart);document.getElementById("cartItems").addEventListener("click",e=>{const remove=e.target.closest("[data-remove]");if(remove){cart.splice(Number(remove.dataset.remove),1);updateCart();return;}const control=e.target.closest("[data-qty]");if(!control)return;const index=Number(control.dataset.index),item=cart[index];if(!item)return;const next=Number(item.qty)+Number(control.dataset.qty);if(next<=0){cart.splice(index,1);updateCart();return;}if(Number(item.productId)>0){const card=document.querySelector('.product-card[data-product-id="'+Number(item.productId)+'"]');const stock=card?Number(card.dataset.stock):0;if(!card||next>stock){toast(card?"Only "+stock+" unit(s) are available.":"Live stock could not be verified. Quantity cannot be increased.");return;}}item.qty=next;updateCart();});
let checkoutReady=false;
async function refreshCheckoutAvailability(){
 const button=document.getElementById("checkout"),submit=document.querySelector('#codForm button[type="submit"]'),note=document.getElementById("checkoutAvailability");
 checkoutReady=false;button.disabled=true;button.textContent="Checkout temporarily unavailable";submit.disabled=true;
 note.textContent="Checking secure order service…";
 try{const response=await fetch("/api/health",{headers:{"Accept":"application/json"},cache:"no-store"});const health=await response.json();checkoutReady=response.ok&&health.ok===true&&health.database==="connected"&&health.checkout_enabled===true;}
 catch{checkoutReady=false;}
 button.disabled=!checkoutReady;button.textContent=checkoutReady?"Continue to checkout":"Checkout temporarily unavailable";
 submit.disabled=!checkoutReady;note.textContent=checkoutReady?"Secure order service is ready. Cash on Delivery is available.":"Order placement is temporarily paused while the secure order service is being prepared. You can still browse products and manage your cart.";
}
document.getElementById("checkout").addEventListener("click",()=>{if(!cart.length){toast("Your cart is empty");return}if(!checkoutReady){toast("Checkout is temporarily unavailable");return}closeCart();openModal("checkoutModal")});
refreshCheckoutAvailability();
let orderSubmitting=false;
document.getElementById("codForm").addEventListener("submit",async e=>{
 e.preventDefault();if(orderSubmitting)return;
 const data=new FormData(e.target);
 if(!cart.length||cart.some(item=>!Number.isSafeInteger(item.productId)||item.productId<1)){document.getElementById("codResult").textContent="This cart contains preview products only. Real orders require verified products from the live catalogue.";return;}
 orderSubmitting=true;const submit=e.target.querySelector('button[type="submit"]');submit.disabled=true;submit.textContent="Submitting securely…";
 try{
  let key=sessionStorage.getItem("cn-checkout-key");if(!key){key=crypto.randomUUID();sessionStorage.setItem("cn-checkout-key",key);}
  const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":key},body:JSON.stringify({name:data.get("name"),phone:data.get("phone"),address:data.get("address"),district:data.get("district"),couponCode:data.get("couponCode"),giftWrap:data.get("giftWrap")==="on",giftMessage:data.get("giftMessage"),giftWrapStyle:data.get("giftWrapStyle"),items:cart.map(item=>({productId:item.productId,quantity:item.qty,variantSelections:getVariantSelections(item)}))})});
  const result=await response.json().catch(()=>({error:"Unexpected server response."}));if(!response.ok)throw new Error(result.error||"Could not submit your order.");
  sessionStorage.removeItem("cn-checkout-key");cart=[];updateCart();closeModal("checkoutModal");toast("Order received: "+result.order.order_number);e.target.reset();
  alert("Thank you. Your COD order "+result.order.order_number+" has been received and is pending confirmation. Total: "+money(result.order.total_bdt)+".");
 }catch(error){document.getElementById("codResult").textContent=error.message;}
 finally{orderSubmitting=false;submit.disabled=false;submit.textContent="Place COD order";}
});
document.getElementById("wishTop").addEventListener("click",()=>toast(wishes.length?wishes.length+" saved item(s) in your wishlist":"Your wishlist is empty"));
document.getElementById("newsletter").addEventListener("submit",e=>{e.preventDefault();document.getElementById("newsletterMsg").textContent="Thanks for your interest! Mailing list integration is pending.";e.target.reset()});
document.getElementById("mobileMenu").addEventListener("click",()=>document.querySelector(".nav").classList.toggle("mobile-open"));
document.getElementById("accountOpen").addEventListener("click",()=>openModal("accountModal"));document.getElementById("accountClose").addEventListener("click",()=>closeModal("accountModal"));
document.getElementById("productClose").addEventListener("click",()=>closeModal("productModal"));document.getElementById("compareOpen").addEventListener("click",()=>{renderCompare();openModal("compareModal")});document.getElementById("compareOpen2").addEventListener("click",()=>{renderCompare();openModal("compareModal")});document.getElementById("compareClose").addEventListener("click",()=>closeModal("compareModal"));document.getElementById("checkoutClose").addEventListener("click",()=>closeModal("checkoutModal"));
["productModal","compareModal","checkoutModal","accountModal"].forEach(id=>document.getElementById(id).addEventListener("click",e=>{if(e.target.id===id)closeModal(id)}));
document.getElementById("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("theme-light");localStorage.setItem("cn-theme",document.body.classList.contains("theme-light")?"light":"dark")});if(localStorage.getItem("cn-theme")==="light")document.body.classList.add("theme-light");
const TRACKING_STAGES=[
 {key:"pending_review",label:"Order received",detail:"Your order has been received for review."},
 {key:"confirmed",label:"Order confirmed",detail:"Your order has been confirmed."},
 {key:"processing",label:"Preparing order",detail:"Your items are being prepared."},
 {key:"shipped",label:"Shipped",detail:"Your parcel has been handed to the courier."},
 {key:"delivered",label:"Delivered",detail:"Your order has been delivered."}
];
function renderOrderTracking(out,order,events){
 out.replaceChildren();
 const card=document.createElement("div");card.className="tracking-card";
 const heading=document.createElement("div");heading.className="tracking-card-heading";
 const title=document.createElement("strong");title.textContent=order.order_number;
 const status=document.createElement("span");status.className="tracking-status "+(order.status==="cancelled"?"is-cancelled":"");status.textContent=String(order.status||"unknown").replaceAll("_"," ");
 heading.append(title,status);card.append(heading);
 const meta=document.createElement("p");meta.className="tracking-meta";
 const created=order.created_at?new Date(order.created_at):null;
 meta.textContent="Placed "+(created&&!Number.isNaN(created.getTime())?created.toLocaleString():"date unavailable")+" · Payment: "+String(order.payment_status||"unknown").replaceAll("_"," ");
 card.append(meta);
 if(order.status==="cancelled"){
  const cancelled=document.createElement("p");cancelled.className="tracking-cancelled";cancelled.textContent="This order has been cancelled. If you need help, please contact customer support.";card.append(cancelled);
 }else{
  const currentIndex=TRACKING_STAGES.findIndex(stage=>stage.key===order.status);
  const timeline=document.createElement("ol");timeline.className="tracking-timeline";
  TRACKING_STAGES.forEach((stage,index)=>{
   const event=[...events].reverse().find(item=>item.to_status===stage.key);
   const item=document.createElement("li");item.className="tracking-stage";
   if(currentIndex>=0&&index<currentIndex)item.classList.add("is-complete");
   if(index===currentIndex)item.classList.add("is-current");
   const marker=document.createElement("span");marker.className="tracking-stage-marker";marker.setAttribute("aria-hidden","true");
   const content=document.createElement("div");content.className="tracking-stage-content";
   const label=document.createElement("strong");label.textContent=stage.label;
   const detail=document.createElement("small");detail.textContent=stage.detail;
   content.append(label,detail);
   if(event&&event.created_at){const time=new Date(event.created_at);if(!Number.isNaN(time.getTime())){const date=document.createElement("time");date.dateTime=time.toISOString();date.textContent=time.toLocaleString();content.append(date);}}
   item.append(marker,content);timeline.append(item);
  });
  card.append(timeline);
 }
 if(order.courier_name||order.courier_tracking_code){
  const courier=document.createElement("div");courier.className="tracking-courier";
  const courierLabel=document.createElement("strong");courierLabel.textContent="Delivery partner";
  const courierInfo=document.createElement("span");courierInfo.textContent=(order.courier_name||"Courier assigned")+(order.courier_tracking_code?" · Tracking code: "+order.courier_tracking_code:"");
  courier.append(courierLabel,courierInfo);card.append(courier);
 }
 if(order.courier_tracking_url){
  try{const url=new URL(order.courier_tracking_url);if(url.protocol==="https:"){
   const link=document.createElement("a");link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.className="tracking-courier-link";link.textContent="Open courier tracking ↗";card.append(link);
  }}catch{}
 }
 out.append(card);
}
document.getElementById("trackingForm").addEventListener("submit",async e=>{
 e.preventDefault();const out=document.getElementById("trackingResult");out.replaceChildren();out.textContent="Checking your order securely…";
 const submit=e.currentTarget.querySelector("button[type=submit],button:not([type])");if(submit){submit.disabled=true;submit.textContent="Checking…";}
 try{
  const response=await fetch("/api/orders/track",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},cache:"no-store",body:JSON.stringify({orderNumber:document.getElementById("trackingRef").value.trim(),phone:document.getElementById("trackingPhone").value.trim()})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"Tracking unavailable.");
  renderOrderTracking(out,data.order,data.events||[]);
 }catch(error){out.textContent=error.message||"Unable to retrieve tracking right now.";}
 finally{if(submit){submit.disabled=false;submit.textContent="Track order";}}
});
let seconds=8*60*60;setInterval(()=>{seconds=seconds>0?seconds-1:8*60*60;const hh=String(Math.floor(seconds/3600)).padStart(2,"0"),mm=String(Math.floor(seconds%3600/60)).padStart(2,"0"),ss=String(seconds%60).padStart(2,"0");document.getElementById("saleClock").textContent="Offer ends in "+hh+":"+mm+":"+ss},1000);
async function loadLiveProducts(){
 try{
  const response=await fetch("/api/products",{headers:{"Accept":"application/json"},cache:"no-store"});
  if(!response.ok){document.getElementById("productGrid").innerHTML='<p class="empty-cart">Live inventory is not connected yet. Product cards are hidden to avoid showing unverified prices or stock.</p>';cards=[];return;}
  const payload=await response.json();const products=Array.isArray(payload.products)?payload.products:[];
  if(!products.length){document.getElementById("productGrid").innerHTML='<p class="empty-cart">No verified products are published yet. Please check back soon.</p>';cards=[];return;}
  const esc=value=>String(value??"").replace(/[&<>"\']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","\'":"&#39;"}[c]));
  document.getElementById("productGrid").innerHTML=products.map(p=>{const image=String(p.image_url||"");const safeImage=/^https:\/\//i.test(image)?esc(image):"";return '<article class="product-card" data-product-id="'+Number(p.id)+'" data-category="'+esc(p.category)+'" data-name="'+esc(p.name)+'" data-description="'+esc(p.description||"")+'" data-stock="'+Number(p.stock_quantity)+'" data-specs="'+esc(JSON.stringify(p.specifications||{}))+'" data-variants="'+esc(JSON.stringify(p.variants||[]))+'" data-model-url="'+esc(p.model_3d_url||"")+'" data-video-url="'+esc(p.video_url||"")+'" data-warranty="'+Number(p.warranty_months||0)+'"><div class="product-photo"><button class="heart" aria-label="Add to wishlist">♡</button><img src="'+safeImage+'" alt="'+esc(p.name)+'" loading="lazy"><span class="quick-view">VIEW DETAILS</span><button class="compare-add" type="button">⇄ Compare</button></div><div class="product-info"><small>'+esc(p.category).toUpperCase()+'</small><h3>'+esc(p.name)+'</h3><div class="rating">CURRENTNAI SELECT <span>Verified listing</span></div><div class="buy-row"><div><strong>৳ '+Number(p.price_bdt).toLocaleString("en-BD")+'</strong>'+(p.compare_at_price_bdt?'<del>৳ '+Number(p.compare_at_price_bdt).toLocaleString("en-BD")+'</del>':"") + '</div><button class="add-cart" '+(Number(p.stock_quantity)<1?"disabled":"")+'>'+(Number(p.stock_quantity)<1?"Out of stock":"＋ Add")+'</button></div></div></article>';}).join("");
  cards=[...document.querySelectorAll(".product-card")];compared=[];bindCardHandlers();const alertSelect=document.getElementById("priceAlertProduct");if(alertSelect)alertSelect.innerHTML='<option value="">Select a product</option>'+products.map(p=>'<option value="'+Number(p.id)+'">'+esc(p.name)+' · ৳ '+Number(p.price_bdt).toLocaleString("en-BD")+'</option>').join("");
 }catch(error){document.getElementById("productGrid").innerHTML='<p class="empty-cart">Live inventory is temporarily unavailable. Please check back soon.</p>';cards=[];}
}
loadLiveProducts();
updateCart();


async function loadStorePromotions(){
 try{
  const response=await fetch("/api/promotions",{cache:"no-store"});if(!response.ok)return;
  const data=await response.json(),promo=(data.promotions||[])[0];if(!promo)return;
  const seenKey="cn-promo-seen-"+promo.id;
  if(localStorage.getItem(seenKey)===new Date().toISOString().slice(0,10))return;
  document.getElementById("promotionTitle").textContent=promo.title;
  document.getElementById("promotionBody").textContent=promo.body;
  const image=document.getElementById("promotionImage");
  if(/^https:\/\//i.test(promo.image_url||"")){image.src=promo.image_url;image.hidden=false;}
  const cta=document.getElementById("promotionCta");
  if(/^https:\/\//i.test(promo.cta_url||"")){cta.href=promo.cta_url;cta.textContent=(promo.cta_label||"Shop now")+" →";cta.hidden=false;}
  const popup=document.getElementById("promotionPopup");
  const close=()=>{popup.classList.remove("open");popup.setAttribute("aria-hidden","true");localStorage.setItem(seenKey,new Date().toISOString().slice(0,10));};
  document.getElementById("promotionClose").addEventListener("click",close,{once:true});
  popup.addEventListener("click",event=>{if(event.target===popup)close();},{once:true});
  window.setTimeout(()=>{popup.classList.add("open");popup.setAttribute("aria-hidden","false");},1800);
 }catch(error){/* Promotion popups are optional and never block shopping. */}
}
let quoteRequestNumber=0;
async function renderCheckoutSummary(){
 const count=document.getElementById("estimateItemCount"),subtotal=document.getElementById("estimateSubtotal"),delivery=document.getElementById("estimateDelivery"),total=document.getElementById("estimateTotal"),discount=document.getElementById("estimateDiscount"),discountRow=document.getElementById("estimateDiscountRow"),hint=document.getElementById("deliveryFeeHint");
 if(!count||!subtotal||!delivery||!total)return;
 const requestNumber=++quoteRequestNumber,form=document.getElementById("codForm"),district=form?.elements.district?.value||"",couponCode=form?.elements.couponCode?.value?.trim()||"",phone=form?.elements.phone?.value?.trim()||"";
 count.textContent=String(cart.reduce((sum,item)=>sum+(Number(item.qty)||0),0));
 subtotal.textContent="—";delivery.textContent=district?"Verifying…":"Select district";total.textContent="—";
 if(discount)discount.textContent="—";if(discountRow)discountRow.hidden=true;
 if(!district){if(hint)hint.textContent="Select your district to request a live server-verified estimate.";return;}
 if(!cart.length||cart.some(item=>!Number.isSafeInteger(item.productId)||item.productId<1)){if(hint)hint.textContent="A live quote requires products from the connected catalogue.";return;}
 if(hint)hint.textContent="Verifying live product prices, stock, delivery and eligible discounts…";
 try{
  const response=await fetch("/api/checkout/quote",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},cache:"no-store",body:JSON.stringify({district,phone,couponCode,items:cart.map(item=>({productId:item.productId,quantity:item.qty,variantSelections:getVariantSelections(item)}))})});
  const result=await response.json().catch(()=>({error:"Unexpected server response."}));
  if(requestNumber!==quoteRequestNumber)return;
  if(!response.ok)throw new Error(result.error||"A live checkout quote is unavailable.");
  const q=result.quote;
  count.textContent=String(q.itemCount);subtotal.textContent=money(q.subtotal);delivery.textContent=money(q.deliveryFee);total.textContent=money(q.total);
  if(discountRow){discountRow.hidden=!(q.discount>0);if(discount)discount.textContent="−"+money(q.discount);}
  if(hint)hint.textContent=q.note||("Server-verified estimate for "+q.district+".");
 }catch(error){
  if(requestNumber!==quoteRequestNumber)return;
  if(hint)hint.textContent=error.message;
  subtotal.textContent="—";delivery.textContent="Unavailable";total.textContent="—";
 }
}
async function loadDeliveryFeeHint(){
 const form=document.getElementById("codForm");if(!form)return;
 form.elements.district.addEventListener("change",renderCheckoutSummary);
 let couponRefreshTimer=null;
 form.elements.couponCode.addEventListener("input",()=>{clearTimeout(couponRefreshTimer);couponRefreshTimer=setTimeout(renderCheckoutSummary,400);});
 form.elements.couponCode.addEventListener("change",renderCheckoutSummary);
 form.elements.phone.addEventListener("change",renderCheckoutSummary);
 form.elements.phone.addEventListener("blur",renderCheckoutSummary);
 renderCheckoutSummary();
}

loadStorePromotions();
loadDeliveryFeeHint();


function escapeEco(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function submitEcoForm(formId,endpoint,resultId,makePayload){
 const form=document.getElementById(formId),out=document.getElementById(resultId);if(!form||!out)return;
 form.addEventListener("submit",async event=>{
  event.preventDefault();const button=form.querySelector('button[type="submit"],button:not([type])');if(button)button.disabled=true;out.textContent="Submitting securely…";
  try{const data=new FormData(form),payload=makePayload(data);const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(payload)});const result=await response.json().catch(()=>({error:"Unexpected server response."}));if(!response.ok)throw new Error(result.error||"Could not submit your request.");out.textContent=result.message||"Submitted successfully.";form.reset();}
  catch(error){out.textContent=error.message;}
  finally{if(button)button.disabled=false;}
 });
}
submitEcoForm("supportRequestForm","/api/support/requests","supportRequestResult",d=>Object.fromEntries(["request_type","name","phone","email","order_number","product_name","serial_number","subject","message","website"].map(k=>[k,d.get(k)])));
submitEcoForm("reviewForm","/api/reviews","reviewResult",d=>({name:d.get("name"),phone:d.get("phone"),rating:Number(d.get("rating")),product_id:d.get("product_id")||null,review_text:d.get("review_text"),website:d.get("website")}));
submitEcoForm("businessLeadForm","/api/business/leads","businessLeadResult",d=>Object.fromEntries(["lead_type","name","phone","email","organization","details","website"].map(k=>[k,d.get(k)])));
async function loadPublicCommunity(){
 const faq=document.getElementById("faqList"),articles=document.getElementById("articleList"),reviews=document.getElementById("reviewList");
 try{const r=await fetch("/api/faqs",{cache:"no-store"});if(r.ok){const d=await r.json();faq.innerHTML=d.faqs.length?d.faqs.map(f=>'<details class="faq-item"><summary>'+escapeEco(f.question)+'</summary><p>'+escapeEco(f.answer)+'</p></details>').join(""):'<p class="demo-note">No FAQs have been published yet.</p>';}}catch{}
 try{const r=await fetch("/api/articles",{cache:"no-store"});if(r.ok){const d=await r.json();articles.innerHTML=d.articles.length?d.articles.map(a=>'<article class="article-card" data-article-slug="'+escapeEco(a.slug)+'">'+(a.cover_image_url&&/^https:\/\//i.test(a.cover_image_url)?'<img src="'+escapeEco(a.cover_image_url)+'" alt="" loading="lazy">':"")+'<div><small>'+escapeEco(a.author_name||"CurrentNai Editorial")+'</small><h3>'+escapeEco(a.title)+'</h3><p>'+escapeEco(a.excerpt)+'</p></div></article>').join(""):'<p class="demo-note">No buying guides have been published yet.</p>';}}catch{}
 try{const r=await fetch("/api/reviews",{cache:"no-store"});if(r.ok){const d=await r.json();reviews.innerHTML=d.reviews.length?d.reviews.map(v=>'<article class="review-card"><div class="review-stars">'+("★".repeat(Number(v.rating)))+("☆".repeat(5-Number(v.rating)))+'</div><b>'+escapeEco(v.customer_name)+'</b>'+(v.verified_purchase?'<span class="verified-review">Verified purchase</span>':"")+'<p>'+escapeEco(v.review_text)+'</p></article>').join(""):'<p class="demo-note">No published reviews yet. You can be the first to share a review.</p>';}}catch{}
}
loadPublicCommunity();


document.getElementById("articleList")?.addEventListener("click",async event=>{
 const card=event.target.closest("[data-article-slug]");if(!card)return;
 try{
  const response=await fetch("/api/articles/"+encodeURIComponent(card.dataset.articleSlug),{cache:"no-store"});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"Article unavailable.");
  const a=data.article,content=document.getElementById("articleModalContent");
  content.innerHTML='<span class="section-kicker">'+escapeEco(a.author_name)+'</span><h2>'+escapeEco(a.title)+'</h2><p class="article-date">'+(a.published_at?new Date(a.published_at).toLocaleDateString():"")+'</p>'+(a.cover_image_url&&/^https:\/\//i.test(a.cover_image_url)?'<img class="article-hero-image" src="'+escapeEco(a.cover_image_url)+'" alt="">':"")+'<div class="article-body">'+escapeEco(a.content).replace(/\n/g,"<br>")+'</div>';
  const modal=document.getElementById("articleModal");modal.classList.add("open");modal.setAttribute("aria-hidden","false");
 }catch(error){toast(error.message);}
});
document.getElementById("articleClose")?.addEventListener("click",()=>{const m=document.getElementById("articleModal");m.classList.remove("open");m.setAttribute("aria-hidden","true");});
document.getElementById("articleModal")?.addEventListener("click",e=>{if(e.target.id==="articleModal"){e.currentTarget.classList.remove("open");e.currentTarget.setAttribute("aria-hidden","true");}});

document.getElementById("finderForm")?.addEventListener("submit",event=>{
 event.preventDefault();const d=new FormData(event.currentTarget),budget=d.get("budget"),category=d.get("category");let count=0;
 cards.forEach(card=>{const price=priceOf(card),matchBudget=budget==="any"||price<=Number(budget),matchCategory=category==="all"||card.dataset.category===category;card.hidden=!(matchBudget&&matchCategory);if(!card.hidden)count++;});
 document.getElementById("finderMessage").textContent=count?count+" matching product(s) in the current live catalogue.":"No products match these filters. Try a higher budget or another category.";
 document.getElementById("products").scrollIntoView({behavior:"smooth"});
});
document.getElementById("voiceSearch")?.addEventListener("click",()=>{
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech){toast("Voice search is not supported in this browser.");return;}
 const recognition=new Speech();recognition.lang="bn-BD";recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>toast("Listening…");
 recognition.onresult=event=>{const q=event.results[0][0].transcript;document.getElementById("searchInput").value=q;searchProducts(q);};
 recognition.onerror=()=>toast("Voice search could not start. Check microphone permission.");
 recognition.start();
});
document.getElementById("emiForm")?.addEventListener("submit",event=>{
 event.preventDefault();const d=new FormData(event.currentTarget),principal=Number(d.get("amount")),annual=Number(d.get("rate")),months=Number(d.get("months")),out=document.getElementById("emiResult");
 if(!Number.isFinite(principal)||principal<=0||principal>10000000||!Number.isFinite(annual)||annual<0||annual>50||!Number.isInteger(months)||months<1){out.textContent="Enter valid values to calculate.";return;}
 const r=annual/1200,payment=r===0?principal/months:principal*r/(1-Math.pow(1+r,-months));
 out.textContent="Estimated monthly payment: "+money(Math.ceil(payment))+" · Total: "+money(Math.ceil(payment*months))+" · Interest estimate: "+money(Math.max(0,Math.ceil(payment*months-principal)))+". Bank fees, eligibility and actual partner terms are not included.";
});

submitEcoForm("tradeInForm","/api/trade-in/requests","tradeInResult",d=>Object.fromEntries(["name","phone","email","brand","model","condition_grade","accessories","notes","website"].map(k=>[k,d.get(k)])));
document.getElementById("warrantyCheckForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const d=new FormData(e.currentTarget),out=document.getElementById("warrantyCheckResult");out.textContent="Checking registry…";
 try{const r=await fetch("/api/warranty/check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({serial_number:d.get("serial_number"),phone:d.get("phone")})});const x=await r.json();if(!r.ok)throw new Error(x.error||"Could not verify warranty.");out.textContent=x.warranty.product_name+" · "+x.warranty.status.toUpperCase()+" · Valid through "+new Date(x.warranty.warranty_end).toLocaleDateString()+(x.warranty.service_center?" · "+x.warranty.service_center:"");}
 catch(error){out.textContent=error.message;}
});

submitEcoForm("priceAlertForm","/api/price-alerts","priceAlertResult",d=>({product_id:Number(d.get("product_id")),phone:d.get("phone"),email:d.get("email"),target_price_bdt:d.get("target_price_bdt")||null,consent_sms:d.get("consent_sms")==="on",consent_email:d.get("consent_email")==="on",website:d.get("website")}));

async function loadStoreBundles(){
 const box=document.getElementById("bundleGrid");if(!box)return;
 try{const response=await fetch("/api/bundles",{cache:"no-store"});if(!response.ok)throw new Error("Bundles unavailable.");const data=await response.json();
 box.innerHTML=data.bundles.length?data.bundles.map(b=>{const items=Array.isArray(b.items)?b.items:[],subtotal=items.reduce((n,p)=>n+Number(p.price_bdt)*Number(p.quantity||1),0),discount=Math.min(subtotal,Number(b.discount_bdt));return '<article class="bundle-card"><span class="section-kicker">CURATED KIT</span><h3>'+escapeEco(b.title)+'</h3><p>'+escapeEco(b.description)+'</p><ul>'+items.map(p=>'<li>'+escapeEco(p.name)+' × '+Number(p.quantity||1)+'</li>').join("")+'</ul><div class="bundle-pricing"><del>'+money(subtotal)+'</del><b>'+money(subtotal-discount)+'</b><small>Save '+money(discount)+'</small></div><button class="primary-btn" data-bundle-items="'+escapeEco(JSON.stringify(items))+'">Add complete kit →</button></article>';}).join(""):'<p class="demo-note">No curated bundles are currently published.</p>';
 }catch(error){box.innerHTML='<p class="demo-note">Bundle catalogue is temporarily unavailable.</p>';}
}
document.getElementById("bundleGrid")?.addEventListener("click",event=>{
 const button=event.target.closest("[data-bundle-items]");if(!button)return;
 let items=[];try{items=JSON.parse(button.dataset.bundleItems);}catch{}
 if(!items.length){toast("This bundle is not available.");return;}
 for(const item of items){const card=document.querySelector('.product-card[data-product-id="'+Number(item.id)+'"]');if(!card||Number(card.dataset.stock)<Number(item.quantity||1)){toast("A bundle item is currently unavailable.");return;}}
 for(const item of items){const card=document.querySelector('.product-card[data-product-id="'+Number(item.id)+'"]');for(let n=0;n<Number(item.quantity||1);n++)addCart(card);}
 toast("Bundle added. Savings apply at checkout when the complete kit is in your cart.");
});
loadStoreBundles();

const aiPanel=document.getElementById("aiConcierge");
document.getElementById("aiConciergeOpen")?.addEventListener("click",()=>{aiPanel?.classList.add("open");aiPanel?.setAttribute("aria-hidden","false");});
document.getElementById("aiConciergeClose")?.addEventListener("click",()=>{aiPanel?.classList.remove("open");aiPanel?.setAttribute("aria-hidden","true");});
document.getElementById("aiConciergeForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,d=new FormData(form),box=document.getElementById("aiConciergeMessages"),button=form.querySelector("button"),file=d.get("image");
 let imageData="",imageMime="";
 if(file&&file.size){if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>2*1024*1024){toast("Choose a JPG, PNG or WebP image up to 2 MB.");return;}imageMime=file.type;imageData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]||"");reader.onerror=reject;reader.readAsDataURL(file);});}
 const question=String(d.get("message")||"").trim();if(!question&&!imageData){toast("Enter a question or choose a product photo.");return;}
 const user=document.createElement("p");user.className="ai-message user";user.textContent=question||(file&&file.name?"Photo search: "+file.name:"Product photo");box.appendChild(user);
 const waiting=document.createElement("p");waiting.className="ai-message";waiting.textContent="Checking the live catalogue…";box.appendChild(waiting);box.scrollTop=box.scrollHeight;button.disabled=true;
 try{const response=await fetch("/api/ai/shopping-assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:question,budget:d.get("budget")||0,category:d.get("category"),image_data:imageData,image_mime:imageMime})});const result=await response.json();if(!response.ok)throw new Error(result.error||"AI assistant unavailable.");waiting.textContent=result.answer;}
 catch(error){waiting.textContent=error.message;}
 finally{button.disabled=false;box.scrollTop=box.scrollHeight;form.elements.message.value="";form.elements.image.value="";form.elements.message.focus();}
});

async function loadProductVideoGallery(){
 const box=document.getElementById("videoGallery");if(!box)return;
 try{const response=await fetch("/api/products",{cache:"no-store"});if(!response.ok)throw new Error("Catalogue unavailable");const data=await response.json(),videos=(data.products||[]).filter(p=>p.video_url&&/^https:\/\//i.test(p.video_url));
 box.innerHTML=videos.length?videos.map(p=>'<article class="video-card"><div class="video-frame">'+(/\.mp4(?:[?#].*)?$/i.test(p.video_url)?'<video controls preload="metadata" poster="'+escapeEco(p.image_url||"")+'" src="'+escapeEco(p.video_url)+'"></video>':'<a href="'+escapeEco(p.video_url)+'" target="_blank" rel="noopener">Watch unboxing video ↗</a>')+'</div><div><b>'+escapeEco(p.name)+'</b><span>'+money(Number(p.price_bdt))+'</span><button type="button" data-video-product="'+Number(p.id)+'">View product & buy →</button></div></article>').join(""):'<p class="demo-note">No product videos published yet.</p>';
 }catch{box.innerHTML='<p class="demo-note">Product video gallery is temporarily unavailable.</p>';}
}
document.getElementById("videoGallery")?.addEventListener("click",event=>{
 const button=event.target.closest("[data-video-product]");if(!button)return;
 const card=document.querySelector('.product-card[data-product-id="'+Number(button.dataset.videoProduct)+'"]');
 if(card){card.click();document.getElementById("products").scrollIntoView({behavior:"smooth"});}
});
loadProductVideoGallery();

document.getElementById("faqSearch")?.addEventListener("input",event=>{
 const query=event.target.value.trim().toLowerCase();
 document.querySelectorAll("#faqList .faq-item").forEach(item=>{item.hidden=!item.textContent.toLowerCase().includes(query);});
});

/* Privacy-first consent controls. Optional trackers must never load before opt-in. */
(()=>{
 const key="cn-privacy-consent-v1";
 const panel=document.getElementById("privacyConsent");
 const openButton=document.getElementById("privacySettingsOpen");
 const analytics=document.getElementById("privacyAnalytics");
 const marketing=document.getElementById("privacyMarketing");
 if(!panel||!openButton||!analytics||!marketing)return;
 let saved=null;
 try{saved=JSON.parse(localStorage.getItem(key)||"null");}catch{}
 const valid=saved&&saved.version===1&&typeof saved.analytics==="boolean"&&typeof saved.marketing==="boolean";
 const apply=choice=>{
  const clean={version:1,essential:true,analytics:choice.analytics===true,marketing:choice.marketing===true,updatedAt:new Date().toISOString()};
  localStorage.setItem(key,JSON.stringify(clean));
  saved=clean;
  /* Deliberately no third-party pixels are loaded here. Tracking vendors may only be
     configured in a later release with explicit IDs, CSP allowlists and consent gating. */
  panel.hidden=true;
  panel.setAttribute("aria-hidden","true");
  openButton.focus();
 };
 const open=()=>{
  analytics.checked=valid?saved.analytics:false;
  marketing.checked=valid?saved.marketing:false;
  panel.hidden=false;
  panel.setAttribute("aria-hidden","false");
  document.getElementById("privacyReject").focus();
 };
 openButton.addEventListener("click",open);
 document.getElementById("privacyAccept").addEventListener("click",()=>apply({analytics:true,marketing:true}));
 document.getElementById("privacyReject").addEventListener("click",()=>apply({analytics:false,marketing:false}));
 document.getElementById("privacySave").addEventListener("click",()=>apply({analytics:analytics.checked,marketing:marketing.checked}));
 if(!valid)open();
})();


/* Accessible product detail controls: selectable options and stock-bounded quantity. */
function getVariantSelections(item) {
  if (Array.isArray(item.variantSelections)) return item.variantSelections;
  const card = document.querySelector('.product-card[data-product-id="' + Number(item.productId) + '"]');
  let groups = [];
  try { groups = JSON.parse(card?.dataset.variants || "[]"); } catch {}
  const legacy = String(item.variantLabel || "").split(" / ");
  return groups.map((group, index) => ({ name: group.name, option: legacy[index] || group.options?.[0] || "" }));
}
addCart = function(card, quantity = 1, variantSelections = null) {
  const productId = Number(card.dataset.productId) || null;
  const name = card.dataset.name;
  const price = priceOf(card);
  const stock = Number(card.dataset.stock);
  if (productId && (!Number.isFinite(stock) || stock < 1)) { toast(name + " is out of stock"); return; }
  let configured = [];
  try { configured = JSON.parse(card.dataset.variants || "[]"); } catch {}
  const selections = Array.isArray(variantSelections) ? variantSelections : configured.map(group => ({ name: group.name, option: group.options?.[0] || "" }));
  const option = selections.map(item => item.name + ": " + item.option).join(" / ");
  const selectionKey = JSON.stringify(selections);
  const sameProduct = item => productId ? Number(item.productId) === productId : !item.productId && item.name === name;
  const currentTotal = cart.filter(sameProduct).reduce((sum, item) => sum + Math.max(0, Number(item.qty) || 0), 0);
  const requested = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
  const allowed = productId ? Math.min(requested, Math.max(0, stock - currentTotal)) : requested;
  if (allowed < 1) { toast("Only " + stock + " unit(s) are available."); return; }
  const found = cart.find(item => sameProduct(item) && JSON.stringify(getVariantSelections(item)) === selectionKey);
  if (found) found.qty = Number(found.qty) + allowed;
  else cart.push({productId, name, price, qty:allowed, variantSelections:selections, ...(option ? {variantLabel:option} : {})});
  updateCart();
  toast(name + (option ? " · " + option : "") + " added to cart");
};
const currentNaiLegacyShowProduct = showProduct;
showProduct = function(card) {
  currentNaiLegacyShowProduct(card);
  const content = document.getElementById("productModalContent");
  if (!content || !document.getElementById("modalAddCart")) return;
  const stock = Math.max(0, Number(card.dataset.stock) || 0);
  const optionGroups = [...content.querySelectorAll(".variant-row")];
  optionGroups.forEach(group => {
    group.querySelectorAll("button").forEach((button, index) => {
      button.type = "button";
      button.classList.toggle("selected", index === 0);
      button.setAttribute("aria-pressed", String(index === 0));
      button.addEventListener("click", () => {
        group.querySelectorAll("button").forEach(option => {
          const active = option === button;
          option.classList.toggle("selected", active);
          option.setAttribute("aria-pressed", String(active));
        });
      });
    });
  });
  const purchase = document.createElement("div");
  purchase.className = "product-purchase-row";
  purchase.innerHTML = '<label for="modalQuantity">Quantity</label><div class="quantity-control"><button type="button" id="modalQtyDown" aria-label="Decrease quantity">−</button><input id="modalQuantity" type="number" min="1" max="' + Math.max(1, stock) + '" value="1" inputmode="numeric"><button type="button" id="modalQtyUp" aria-label="Increase quantity">+</button></div><span class="product-stock-note">' + (stock ? stock + ' in stock' : 'Currently unavailable') + '</span>';
  const addButton = content.querySelector("#modalAddCart");
  addButton.parentNode.insertBefore(purchase, addButton);
  const qty = purchase.querySelector("#modalQuantity");
  const clamp = () => { qty.value = String(Math.max(1, Math.min(Math.max(1, stock), Math.floor(Number(qty.value) || 1)))); };
  qty.addEventListener("change", clamp);
  purchase.querySelector("#modalQtyDown").addEventListener("click", () => { qty.value = String(Math.max(1, Number(qty.value) - 1)); });
  purchase.querySelector("#modalQtyUp").addEventListener("click", () => { qty.value = String(Math.min(Math.max(1, stock), Number(qty.value) + 1)); });
  addButton.addEventListener("click", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!stock) return;
    clamp();
    const selected = [...content.querySelectorAll(".variant-row")].map(group => ({
      name: group.parentElement.querySelector("b")?.textContent.trim() || "",
      option: group.querySelector("button.selected")?.textContent.trim() || ""
    })).filter(item => item.name && item.option);
    addCart(card, Number(qty.value), selected);
    closeModal("productModal");
  }, true);
};

/* Keep cart quantities stock-safe across all selected variants of the same product. */
document.getElementById("cartItems").addEventListener("click", event => {
  const remove = event.target.closest("[data-remove]");
  const control = event.target.closest("[data-qty]");
  if (!remove && !control) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const index = Number((remove || control).dataset.index ?? (remove || control).dataset.remove);
  const item = cart[index];
  if (!item) return;
  if (remove) { cart.splice(index, 1); updateCart(); return; }
  const delta = Number(control.dataset.qty);
  const next = Number(item.qty) + delta;
  if (next <= 0) { cart.splice(index, 1); updateCart(); return; }
  if (delta > 0 && Number(item.productId) > 0) {
    const card = document.querySelector('.product-card[data-product-id="' + Number(item.productId) + '"]');
    const stock = card ? Number(card.dataset.stock) : 0;
    const total = cart.filter(p => Number(p.productId) === Number(item.productId)).reduce((sum,p) => sum + Number(p.qty || 0), 0);
    if (!card || total >= stock) { toast(card ? "Only " + stock + " unit(s) are available." : "Live stock could not be verified. Quantity cannot be increased."); return; }
  }
  item.qty = next;
  updateCart();
}, true);
