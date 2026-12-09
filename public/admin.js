"use strict";
const $ = (id) => document.getElementById(id);
let adminKey = "";
let productCache = [];
let ordersCache = [];
function esc(value){return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function api(path,options={}) {
  const response=await fetch(path,{...options,credentials:"same-origin",headers:{"Content-Type":"application/json",...(adminKey?{"X-Admin-Key":adminKey}:{}),...(options.headers||{})},cache:"no-store"});
  const data=await response.json().catch(()=>({error:"Unexpected server response."}));
  if(!response.ok) throw new Error(data.error||"Request failed.");
  return data;
}
function setMessage(id,message){$(id).textContent=message;}
function statusButtons(order){
 const actions={pending_review:[["confirmed","Confirm"],["cancelled","Cancel"]],confirmed:[["processing","Start processing"],["cancelled","Cancel"]],processing:[["shipped","Mark shipped"],["cancelled","Cancel"]],shipped:[["delivered","Mark delivered"]],delivered:[],cancelled:[]};
 return (actions[order.status]||[]).map(([status,label])=>'<button data-order="'+esc(order.order_number)+'" data-status="'+status+'" '+(status==="cancelled"?'class="cancel"':"")+'>'+label+'</button>').join("");
}
function orderCard(o){
 const items=Array.isArray(o.items)?o.items:[];
 return '<article class="order-card"><div class="order-top"><div><h3>'+esc(o.order_number)+'</h3><div class="order-meta">'+new Date(o.created_at).toLocaleString()+' · '+esc(o.payment_method).toUpperCase()+' · '+esc(o.payment_status)+'</div></div><span class="status-pill">'+esc(o.status.replaceAll("_"," ").toUpperCase())+'</span></div><div class="order-customer"><b>'+esc(o.customer_name)+'</b> · '+esc(o.phone)+'<br>'+esc(o.delivery_address)+' · '+esc(o.district)+'</div><div class="order-items">'+items.map(i=>esc(i.product_name)+(i.variant_label?'<small>Option: '+esc(i.variant_label)+'</small>':"")+' × '+esc(i.quantity)+' — ৳ '+Number(i.unit_price_bdt).toLocaleString("en-BD")).join("<br>")+'</div><div class="order-top"><div class="order-meta">Subtotal ৳ '+Number(o.subtotal_bdt).toLocaleString("en-BD")+' · Savings ৳ '+Number(o.discount_bdt||0).toLocaleString("en-BD")+' · Delivery ৳ '+Number(o.delivery_fee_bdt).toLocaleString("en-BD")+'</div><b>৳ '+Number(o.total_bdt).toLocaleString("en-BD")+'</b></div><div class="order-meta">Courier: '+esc(o.courier_name||"Not assigned")+' · Gift wrap: '+(o.gift_wrap_requested?"Requested · "+esc(o.gift_wrap_style||"No style preference")+" · fee ৳ "+Number(o.gift_wrap_fee_bdt||0).toLocaleString("en-BD"):"No")+(o.gift_message?' · Message: '+esc(o.gift_message):"")+' · Tracking: '+esc(o.courier_tracking_code||"—")+' '+(o.courier_tracking_url?'<a href="'+esc(o.courier_tracking_url)+'" target="_blank" rel="noopener">Open tracking ↗</a>':"")+'</div><div class="order-actions">'+statusButtons(o)+'<button data-courier-order="'+esc(o.order_number)+'">Set courier tracking</button></div></article>';
}
function renderOrders(){
 const query=$("orderSearch").value.trim().toLowerCase();
 const status=$("statusFilter").value;
 const filtered=ordersCache.filter(o=>{
  if(status&&o.status!==status)return false;
  if(!query)return true;
  return [o.order_number,o.customer_name,o.phone,o.district,o.delivery_address,o.courier_name,o.courier_tracking_code]
   .some(value=>String(value||"").toLowerCase().includes(query));
 });
 $("orderCount").textContent="Showing "+filtered.length+" of "+ordersCache.length+" recent orders";
 const count=(value)=>ordersCache.filter(o=>o.status===value).length;
 $("orderSummary").innerHTML='<span><b>'+ordersCache.length+'</b> Loaded</span><span><b>'+count("pending_review")+'</b> Awaiting review</span><span><b>'+count("processing")+'</b> Processing</span><span><b>'+count("shipped")+'</b> Shipped</span><span><b>'+count("delivered")+'</b> Delivered</span>';
 $("orderList").innerHTML=filtered.length?filtered.map(orderCard).join(""):'<div class="empty">No matching orders. Try another search or status.</div>';
}
async function loadOrders(){
 $("orderList").innerHTML='<div class="empty">Loading orders…</div>';
 try{
  const data=await api("/api/admin/orders?limit=100");
  ordersCache=Array.isArray(data.orders)?data.orders:[];
  renderOrders();
  setMessage("ordersMessage","");
 }catch(e){ordersCache=[];$("orderSummary").textContent="";setMessage("ordersMessage",e.message);$("orderList").innerHTML='<div class="empty">Unable to load orders.</div>';}
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();
 try{
  await api("/api/admin/login",{method:"POST",body:JSON.stringify({username:$("adminUsername").value,password:$("adminPassword").value})});
  $("adminPassword").value="";$("loginPanel").hidden=true;$("ordersPanel").hidden=false;await loadOrders();
 }catch(err){$("adminPassword").value="";setMessage("loginMessage",err.message);}
});
$("refreshOrders").addEventListener("click",loadOrders);
$("statusFilter").addEventListener("change",renderOrders);
$("orderSearch").addEventListener("input",renderOrders);
$("logoutAdmin").addEventListener("click",async()=>{try{await api("/api/admin/logout",{method:"POST",body:"{}"});}catch{}adminKey="";sessionStorage.removeItem("cn-admin-key");$("ordersPanel").hidden=true;$("loginPanel").hidden=false;$("adminPassword").value="";});
$("orderList").addEventListener("click",async e=>{
 const courier=e.target.closest("button[data-courier-order]");
 if(courier){const name=prompt("Courier name (e.g. Pathao Courier):")||"",code=prompt("Tracking code (optional):")||"",url=prompt("Courier tracking URL (HTTPS, optional):")||"";try{await api("/api/admin/orders/"+encodeURIComponent(courier.dataset.courierOrder)+"/tracking",{method:"PATCH",body:JSON.stringify({courier_name:name,courier_tracking_code:code,courier_tracking_url:url})});setMessage("ordersMessage","Courier tracking updated.");await loadOrders();}catch(error){setMessage("ordersMessage",error.message);}return;}

 const btn=e.target.closest("button[data-order][data-status]");if(!btn)return;
 if(btn.dataset.status==="cancelled"&&!confirm("Cancel this order and restore its stock?"))return;
 btn.disabled=true;
 try{await api("/api/admin/orders/"+encodeURIComponent(btn.dataset.order)+"/status",{method:"PATCH",body:JSON.stringify({status:btn.dataset.status})});setMessage("ordersMessage","Order updated.");await loadOrders();}
 catch(err){setMessage("ordersMessage",err.message);btn.disabled=false;}
});

async function loadProducts(){
 $("productList").innerHTML='<div class="empty">Loading products…</div>';
 try{
  const data=await api("/api/admin/products");productCache=data.products;
  $("productList").innerHTML=data.products.length?data.products.map(p=>'<div class="product-row"><div><b>'+esc(p.name)+'</b><br><small>'+esc(p.sku)+' · '+esc(p.slug)+'</small></div><div>৳ '+Number(p.price_bdt).toLocaleString("en-BD")+'</div><div>Stock: '+Number(p.stock_quantity)+'</div><div>'+(p.is_published?"Published":"Draft")+(p.is_active?"":" · Inactive")+'</div><div><button data-product-edit="'+p.id+'">Edit</button> <button data-product-publish="'+p.id+'" data-published="'+(!p.is_published)+'">'+(p.is_published?"Unpublish":"Publish")+'</button> <button data-product-stock="'+p.id+'" data-stock="'+p.stock_quantity+'">Stock</button></div></div>').join(""):'<div class="empty">No products yet. Add your first verified product above.</div>';
 }catch(e){$("productList").innerHTML='<div class="empty">'+esc(e.message)+'</div>';}
}
$("showProducts").addEventListener("click",()=>{$("ordersPanel").hidden=true;$("productsPanel").hidden=false;loadProducts();});
$("showOrders").addEventListener("click",()=>{$("productsPanel").hidden=true;$("ordersPanel").hidden=false;});
const productImageInput=$("productImageFile");
productImageInput?.addEventListener("change",async()=>{
 const file=productImageInput.files&&productImageInput.files[0];
 if(!file)return;
 const allowed=["image/jpeg","image/png","image/webp"];
 if(!allowed.includes(file.type)||file.size<16||file.size>5*1024*1024){
  setMessage("productMessage","Choose a JPG, PNG or WebP image up to 5 MB.");
  productImageInput.value="";
  return;
 }
 const form=$("productForm");
 const uploadButton=productImageInput.closest("label");
 if(uploadButton)uploadButton.setAttribute("aria-busy","true");
 setMessage("productMessage","Uploading image securely…");
 try{
  const response=await fetch("/api/admin/uploads/image",{
   method:"POST",
   credentials:"same-origin",
   headers:{"Content-Type":file.type},
   body:file,
   cache:"no-store"
  });
  const result=await response.json().catch(()=>({error:"Unexpected server response."}));
  if(!response.ok)throw new Error(result.error||"Image upload failed.");
  const publicUrl=String(result.publicUrl||"");
  const parsedUrl=new URL(publicUrl);
  if(parsedUrl.protocol!=="https:"||!parsedUrl.hostname)throw new Error("The image service returned an unsafe URL.");
  form.elements.image_url.value=publicUrl;
  setMessage("productMessage","Image uploaded successfully. Save the product to apply it.");
 }catch(error){
  setMessage("productMessage",error.message||"Could not upload the image.");
 }finally{
  productImageInput.value="";
  if(uploadButton)uploadButton.removeAttribute("aria-busy");
 }
});

$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget;const data=new FormData(form);
 let specifications,variants;try{specifications=JSON.parse(data.get("specifications")||"{}");variants=JSON.parse(data.get("variants")||"[]");}catch{ $("productMessage").textContent="Specifications and variants must be valid JSON.";return;}const payload={sku:data.get("sku"),slug:data.get("slug"),name:data.get("name"),category:data.get("category"),price_bdt:Number(data.get("price_bdt")),compare_at_price_bdt:data.get("compare_at_price_bdt")||null,stock_quantity:Number(data.get("stock_quantity")),image_url:data.get("image_url"),description:data.get("description"),warranty_months:Number(data.get("warranty_months")||0),model_3d_url:data.get("model_3d_url"),video_url:data.get("video_url"),specifications,variants,is_published:data.get("is_published")==="on"};
 try{const editId=form.dataset.editId;await api(editId?"/api/admin/products/"+editId:"/api/admin/products",{method:editId?"PATCH":"POST",body:JSON.stringify(payload)});form.reset();form.dataset.editId="";$("productMessage").textContent="Product saved. It will appear in the store only if published.";await loadProducts();}
 catch(err){$("productMessage").textContent=err.message;}
});
$("productList").addEventListener("click",async e=>{
 const edit=e.target.closest("button[data-product-edit]");
 if(edit){const p=productCache.find(item=>String(item.id)===edit.dataset.productEdit);if(!p)return;const form=$("productForm");form.dataset.editId=p.id;for(const key of ["sku","slug","name","category","price_bdt","compare_at_price_bdt","stock_quantity","description","image_url","warranty_months","model_3d_url","video_url"])if(form.elements[key])form.elements[key].value=p[key]??"";form.elements.specifications.value=JSON.stringify(p.specifications||{},null,2);form.elements.variants.value=JSON.stringify(p.variants||[],null,2);form.elements.is_published.checked=Boolean(p.is_published);form.scrollIntoView({behavior:"smooth",block:"start"});return;}
 const publish=e.target.closest("button[data-product-publish]");
 const stock=e.target.closest("button[data-product-stock]");
 if(!publish&&!stock)return;
 const id=publish?publish.dataset.productPublish:stock.dataset.productStock;
 let payload;
 if(publish){payload={is_published:publish.dataset.published==="true"};}
 else{const next=prompt("Set available stock quantity:",stock.dataset.stock);if(next===null)return;payload={stock_quantity:Number(next)};}
 try{await api("/api/admin/products/"+id,{method:"PATCH",body:JSON.stringify(payload)});$("productMessage").textContent="Product updated.";await loadProducts();}
 catch(err){$("productMessage").textContent=err.message;}
});

api("/api/admin/session").then(()=>{$("loginPanel").hidden=true;$("ordersPanel").hidden=false;loadOrders();}).catch(()=>{});
