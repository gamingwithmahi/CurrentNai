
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
function updateCart(){const count=cart.reduce((a,b)=>a+b.qty,0);document.getElementById("cartCount").textContent=count;document.getElementById("drawerCount").textContent="("+count+")";document.getElementById("cartTotal").textContent=money(cart.reduce((a,b)=>a+b.price*b.qty,0));document.getElementById("cartItems").innerHTML=cart.length?cart.map((p,i)=>'<div class="cart-line"><div><b>'+p.name+'</b><small>'+p.qty+' × '+money(p.price)+'</small></div><button data-remove="'+i+'" style="background:none;border:0;color:#ff7c96">Remove</button></div>').join(""):'<p class="empty-cart">Your cart is waiting for something good.</p>';localStorage.setItem("cn-preview-cart",JSON.stringify(cart))}
function openCart(){document.getElementById("cartDrawer").classList.add("open");document.getElementById("scrim").classList.add("show")}
function closeCart(){document.getElementById("cartDrawer").classList.remove("open");document.getElementById("scrim").classList.remove("show")}
function addCart(card){const name=card.dataset.name,price=priceOf(card),found=cart.find(p=>p.name===name);if(found)found.qty++;else cart.push({productId:Number(card.dataset.productId)||null,name,price,qty:1});updateCart();toast(name+" added to cart")}
function showProduct(card){const name=card.dataset.name,price=priceOf(card),img=card.querySelector("img").src;document.getElementById("productModalContent").innerHTML='<div class="product-modal-content"><div><img class="modal-product-image" src="'+img+'" alt="'+name+'"><div class="variant-row"><button>Midnight</button><button>Silver</button><button>Premium</button></div></div><div><span class="section-kicker">CURRENTNAI SELECT</span><h2>'+name+'</h2><h3 style="color:var(--gold)">'+money(price)+'</h3><p>Explore product highlights, available options and essential buying information. Exact manufacturer specifications and warranty terms will be published after product catalogue verification.</p><b>Available options</b><div class="variant-row"><button>Standard</button><button>Premium</button></div><table class="spec-table"><tr><td>Category</td><td>'+card.dataset.category+'</td></tr><tr><td>Availability</td><td>Preview listing</td></tr><tr><td>Delivery</td><td>Bangladesh-wide (subject to service area)</td></tr><tr><td>Warranty</td><td>Confirm on verified product listing</td></tr></table><button class="checkout" id="modalAddCart">Add to cart · '+money(price)+'</button><div class="review-snippet">★★★★★ Customer rating preview · Verified review system pending</div></div></div>';document.getElementById("modalAddCart").addEventListener("click",()=>{addCart(card);closeModal("productModal")});openModal("productModal")}
function renderCompare(){const selected=cards.filter(c=>compared.includes(c.dataset.name));document.getElementById("compareContent").innerHTML=selected.length?'<table class="compare-table"><tr><th>Feature</th>'+selected.map(c=>'<th>'+c.dataset.name+'</th>').join("")+'</tr><tr><td>Price</td>'+selected.map(c=>'<td>'+money(priceOf(c))+'</td>').join("")+'</tr><tr><td>Category</td>'+selected.map(c=>'<td>'+c.dataset.category+'</td>').join("")+'</tr><tr><td>Listing status</td>'+selected.map(()=>'<td>Preview listing</td>').join("")+'</tr></table><p class="demo-note">Full verified technical specification comparison will populate as product data is confirmed.</p>':'Choose products using the Compare control on product cards.'}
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
document.querySelector(".cart-open").addEventListener("click",openCart);document.getElementById("closeCart").addEventListener("click",closeCart);document.getElementById("scrim").addEventListener("click",closeCart);document.getElementById("cartItems").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){cart.splice(Number(b.dataset.remove),1);updateCart()}});
document.getElementById("checkout").addEventListener("click",()=>{if(!cart.length){toast("Your cart is empty");return}closeCart();openModal("checkoutModal")});
let orderSubmitting=false;
document.getElementById("codForm").addEventListener("submit",async e=>{
 e.preventDefault();if(orderSubmitting)return;
 const data=new FormData(e.target);
 if(!cart.length||cart.some(item=>!Number.isSafeInteger(item.productId)||item.productId<1)){document.getElementById("codResult").textContent="This cart contains preview products only. Real orders require verified products from the live catalogue.";return;}
 orderSubmitting=true;const submit=e.target.querySelector('button[type="submit"]');submit.disabled=true;submit.textContent="Submitting securely…";
 try{
  let key=sessionStorage.getItem("cn-checkout-key");if(!key){key=crypto.randomUUID();sessionStorage.setItem("cn-checkout-key",key);}
  const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":key},body:JSON.stringify({name:data.get("name"),phone:data.get("phone"),address:data.get("address"),district:data.get("district"),items:cart.map(item=>({productId:item.productId,quantity:item.qty}))})});
  const result=await response.json().catch(()=>({error:"Unexpected server response."}));if(!response.ok)throw new Error(result.error||"Could not submit your order.");
  sessionStorage.removeItem("cn-checkout-key");cart=[];updateCart();closeModal("checkoutModal");toast("Order received: "+result.order.order_number);e.target.reset();
  alert("Thank you. Your COD order "+result.order.order_number+" has been received and is pending confirmation. Total: "+money(result.order.total_bdt)+".");
 }catch(error){document.getElementById("codResult").textContent=error.message;}
 finally{orderSubmitting=false;submit.disabled=false;submit.textContent="Place COD order";}
});
document.getElementById("wishTop").addEventListener("click",()=>toast(wishes.length?wishes.length+" saved item(s) in your wishlist":"Your wishlist is empty"));
document.getElementById("newsletter").addEventListener("submit",e=>{e.preventDefault();document.getElementById("newsletterMsg").textContent="Thanks for your interest! Mailing list integration is pending.";e.target.reset()});
document.getElementById("mobileMenu").addEventListener("click",()=>document.querySelector(".nav").classList.toggle("mobile-open"));
document.getElementById("accountOpen").addEventListener("click",()=>openModal("accountModal"));document.getElementById("accountClose").addEventListener("click",()=>closeModal("accountModal"));document.getElementById("accountContinue").addEventListener("click",()=>closeModal("accountModal"));
document.getElementById("productClose").addEventListener("click",()=>closeModal("productModal"));document.getElementById("compareOpen").addEventListener("click",()=>{renderCompare();openModal("compareModal")});document.getElementById("compareOpen2").addEventListener("click",()=>{renderCompare();openModal("compareModal")});document.getElementById("compareClose").addEventListener("click",()=>closeModal("compareModal"));document.getElementById("checkoutClose").addEventListener("click",()=>closeModal("checkoutModal"));
["productModal","compareModal","checkoutModal","accountModal"].forEach(id=>document.getElementById(id).addEventListener("click",e=>{if(e.target.id===id)closeModal(id)}));
document.getElementById("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("theme-light");localStorage.setItem("cn-theme",document.body.classList.contains("theme-light")?"light":"dark")});if(localStorage.getItem("cn-theme")==="light")document.body.classList.add("theme-light");
document.getElementById("trackingForm").addEventListener("submit",e=>{e.preventDefault();document.getElementById("trackingResult").textContent="Tracking reference "+document.getElementById("trackingRef").value.trim()+" cannot be verified in preview mode. Live courier status needs the order database and courier integration.";});
let seconds=8*60*60;setInterval(()=>{seconds=seconds>0?seconds-1:8*60*60;const hh=String(Math.floor(seconds/3600)).padStart(2,"0"),mm=String(Math.floor(seconds%3600/60)).padStart(2,"0"),ss=String(seconds%60).padStart(2,"0");document.getElementById("saleClock").textContent="Offer ends in "+hh+":"+mm+":"+ss},1000);
updateCart();
