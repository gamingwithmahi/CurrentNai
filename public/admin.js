"use strict";
const $ = (id) => document.getElementById(id);
let adminKey = "";
function esc(value){return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function api(path,options={}) {
  const response=await fetch(path,{...options,headers:{"Content-Type":"application/json","X-Admin-Key":adminKey,...(options.headers||{})},cache:"no-store"});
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
 return '<article class="order-card"><div class="order-top"><div><h3>'+esc(o.order_number)+'</h3><div class="order-meta">'+new Date(o.created_at).toLocaleString()+' · '+esc(o.payment_method).toUpperCase()+' · '+esc(o.payment_status)+'</div></div><span class="status-pill">'+esc(o.status.replaceAll("_"," ").toUpperCase())+'</span></div><div class="order-customer"><b>'+esc(o.customer_name)+'</b> · '+esc(o.phone)+'<br>'+esc(o.delivery_address)+' · '+esc(o.district)+'</div><div class="order-items">'+items.map(i=>esc(i.product_name)+' × '+esc(i.quantity)+' — ৳ '+Number(i.unit_price_bdt).toLocaleString("en-BD")).join("<br>")+'</div><div class="order-top"><div class="order-meta">Subtotal ৳ '+Number(o.subtotal_bdt).toLocaleString("en-BD")+' · Delivery ৳ '+Number(o.delivery_fee_bdt).toLocaleString("en-BD")+'</div><b>৳ '+Number(o.total_bdt).toLocaleString("en-BD")+'</b></div><div class="order-actions">'+statusButtons(o)+'</div></article>';
}
async function loadOrders(){
 $("orderList").innerHTML='<div class="empty">Loading orders…</div>';
 try{
  const status=$("statusFilter").value;
  const data=await api("/api/admin/orders?limit=100"+(status?"&status="+encodeURIComponent(status):""));
  $("orderCount").textContent=data.orders.length+" order(s)";
  $("orderList").innerHTML=data.orders.length?data.orders.map(orderCard).join(""):'<div class="empty">No orders found.</div>';
  setMessage("ordersMessage","");
 }catch(e){setMessage("ordersMessage",e.message);$("orderList").innerHTML='<div class="empty">Unable to load orders.</div>';}
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();adminKey=$("adminKey").value;
 try{await api("/api/admin/orders?limit=1");sessionStorage.setItem("cn-admin-key",adminKey);$("loginPanel").hidden=true;$("ordersPanel").hidden=false;await loadOrders();}
 catch(err){adminKey="";$("adminKey").value="";setMessage("loginMessage",err.message);}
});
$("refreshOrders").addEventListener("click",loadOrders);
$("statusFilter").addEventListener("change",loadOrders);
$("logoutAdmin").addEventListener("click",()=>{adminKey="";sessionStorage.removeItem("cn-admin-key");$("ordersPanel").hidden=true;$("loginPanel").hidden=false;$("adminKey").value="";});
$("orderList").addEventListener("click",async e=>{
 const btn=e.target.closest("button[data-order][data-status]");if(!btn)return;
 if(btn.dataset.status==="cancelled"&&!confirm("Cancel this order and restore its stock?"))return;
 btn.disabled=true;
 try{await api("/api/admin/orders/"+encodeURIComponent(btn.dataset.order)+"/status",{method:"PATCH",body:JSON.stringify({status:btn.dataset.status})});setMessage("ordersMessage","Order updated.");await loadOrders();}
 catch(err){setMessage("ordersMessage",err.message);btn.disabled=false;}
});
const restored=sessionStorage.getItem("cn-admin-key");
if(restored){adminKey=restored;api("/api/admin/orders?limit=1").then(()=>{$("loginPanel").hidden=true;$("ordersPanel").hidden=false;loadOrders();}).catch(()=>{adminKey="";sessionStorage.removeItem("cn-admin-key");});}
