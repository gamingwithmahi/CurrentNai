export function initCustomerAccount(auth) {
  const dataUrl = window.CURRENTNAI_DATA_API_URL || "";
  const $ = id => document.getElementById(id);
  if (!dataUrl || !$("customerAuthViews")) return;
  let pending = { email:"", password:"", phone:"", name:"" }, activeUser = null;
  const message = value => { if ($("customerAuthMessage")) $("customerAuthMessage").textContent = value || ""; };
  const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const showAuth = mode => {
    $("customerAuthViews").hidden=false; $("customerDashboard").hidden=true;
    $("customerSignInForm").hidden=mode!=="signin"; $("customerSignUpForm").hidden=mode!=="signup"; $("customerVerifyForm").hidden=mode!=="verify"; $("customerForgotForm").hidden=mode!=="forgot"; $("customerResetForm").hidden=mode!=="reset";
    $("authShowSignIn").classList.toggle("active",mode==="signin"); $("authShowSignUp").classList.toggle("active",mode==="signup"); message("");
  };
  async function api(path,options={}) {
    const t=await auth.token(); if(t.error||!t.data?.token)throw new Error(t.error?.message||"Please sign in again.");
    const response=await fetch(dataUrl+path,{method:options.method||"GET",headers:{Authorization:"Bearer "+t.data.token,"Content-Type":"application/json",Accept:"application/json",...(options.headers||{})},body:options.body?JSON.stringify(options.body):undefined,cache:"no-store"});
    const raw=await response.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{}
    if(!response.ok)throw new Error(data?.message||data?.hint||data?.details||data?.error||"Account request failed ("+response.status+").");
    return data;
  }
  async function getProfile(user) {
    const rows=await api("/customer_profiles?select=user_id,email,full_name,phone,phone_verified_at&user_id=eq."+encodeURIComponent(user.id)+"&limit=1");
    if(rows?.[0])return rows[0];
    const inserted=await api("/customer_profiles",{method:"POST",headers:{Prefer:"return=representation"},body:{user_id:user.id,email:user.email||"",full_name:user.name||pending.name||"",phone:pending.phone||""}});
    return Array.isArray(inserted)?inserted[0]:inserted;
  }
  async function loadAddresses(user) {
    const box=$("customerAddressesList");
    try {
      const rows=await api("/customer_addresses?select=id,label,recipient_name,phone,address,district,postal_code,is_default&user_id=eq."+encodeURIComponent(user.id)+"&order=is_default.desc,created_at.desc");
      box.innerHTML=rows.length?rows.map(a=>'<article class="customer-address-card"><b>'+esc(a.label)+(a.is_default?' <span class="verified-review">Default</span>':"")+'</b><p>'+esc(a.recipient_name)+' · '+esc(a.phone)+'<br>'+esc(a.address)+', '+esc(a.district)+' '+esc(a.postal_code)+'</p><button type="button" data-delete-address="'+Number(a.id)+'">Remove</button></article>').join(""):'<p class="demo-note">No saved addresses yet.</p>';
    } catch(e) { box.textContent=e.message; }
  }
  async function loadOrders(profile) {
    const box=$("customerOrdersList");
    if(!profile.phone_verified_at){box.textContent="For privacy, order history appears after CurrentNai support verifies the phone number linked to your account.";return;}
    try {
      const rows=await api("/customer_order_history?select=order_number,status,payment_status,total_bdt,created_at,courier_name,courier_tracking_code,courier_tracking_url,items&order=created_at.desc&limit=30");
      box.innerHTML=rows.length?rows.map(o=>'<article class="customer-order-card"><b>'+esc(o.order_number)+'</b><span>'+esc(String(o.status).replaceAll("_"," "))+' · '+new Date(o.created_at).toLocaleDateString()+'</span><strong>৳ '+Number(o.total_bdt).toLocaleString("en-BD")+'</strong><small>'+((Array.isArray(o.items)?o.items:[]).map(i=>esc(i.product_name)+' × '+Number(i.quantity)).join(', '))+'</small>'+(o.courier_tracking_url&&/^https:\/\//i.test(o.courier_tracking_url)?'<a href="'+esc(o.courier_tracking_url)+'" target="_blank" rel="noopener">Courier tracking ↗</a>':"")+'</article>').join(""):'<p class="demo-note">No orders are linked to this verified phone yet.</p>';
    } catch(e) { box.textContent=e.message; }
  }
  async function loadAfterSales(profile,user) {
    const form=$("customerAfterSalesForm"),box=$("customerAfterSalesList");
    if(!profile.phone_verified_at){form.hidden=true;box.textContent="Verify your purchase phone with CurrentNai support to open return, refund, exchange and warranty requests.";return;}
    form.hidden=false;
    try{
      const rows=await api("/support_requests?select=id,request_type,order_number,subject,message,status,created_at&order=created_at.desc&limit=30");
      box.innerHTML=rows.length?rows.map(r=>'<article class="customer-order-card"><b>'+esc(r.request_type.toUpperCase())+' · '+esc(r.subject)+'</b><span>'+esc(r.order_number||"No order reference")+' · '+new Date(r.created_at).toLocaleDateString()+'</span><strong>'+esc(String(r.status).replaceAll("_"," "))+'</strong><small>'+esc(r.message)+'</small></article>').join(""):'<p class="demo-note">No after-sales requests yet.</p>';
    }catch(e){box.textContent=e.message;}
  }
  async function loadLoyalty(user) {
    try {
      const [accounts,entries]=await Promise.all([api("/loyalty_accounts?select=points_balance&user_id=eq."+encodeURIComponent(user.id)+"&limit=1"),api("/loyalty_ledger?select=points_delta,reason,created_at&user_id=eq."+encodeURIComponent(user.id)+"&order=created_at.desc&limit=20")]);
      $("customerLoyaltyBalance").textContent=Number(accounts?.[0]?.points_balance||0).toLocaleString("en-BD")+" points";
      $("customerLoyaltyLedger").innerHTML=entries.length?entries.map(x=>'<p>'+(x.points_delta>0?"+":"")+Number(x.points_delta)+' points · '+esc(x.reason)+' · '+new Date(x.created_at).toLocaleDateString()+'</p>').join(""):'<p class="demo-note">No reward activity yet. Points are awarded only after delivered orders and verified phone matching.</p>';
    } catch(e) {$("customerLoyaltyBalance").textContent="Rewards wallet unavailable: "+e.message;}
  }
  async function loadDashboard(user) {
    activeUser=user;$("customerAuthViews").hidden=true;$("customerDashboard").hidden=false;$("customerWelcome").textContent="Welcome, "+(user.name||user.email||"CurrentNai customer");message("Loading your account…");
    try {
      const p=await getProfile(user),f=$("customerProfileForm");
      f.elements.full_name.value=p.full_name||user.name||"";f.elements.email.value=user.email||p.email||"";f.elements.phone.value=p.phone||"";f.elements.phone.disabled=Boolean(p.phone_verified_at);
      $("customerPhoneStatus").textContent=p.phone_verified_at?"Phone verified by CurrentNai support.":"Phone not verified. Order history is hidden until support verifies this number.";
      await Promise.all([loadAddresses(user),loadOrders(p),loadAfterSales(p,user),loadLoyalty(user)]);message("");
    } catch(e){message(e.message);}
  }
  async function restore() {
    try {const r=await auth.getSession(),u=r.data?.user||r.data?.session?.user;if(u)await loadDashboard(u);else showAuth("signin");}
    catch {showAuth("signin");}
  }
  $("showForgotPassword").addEventListener("click",()=>showAuth("forgot"));
  $("backToSignIn").addEventListener("click",()=>showAuth("signin"));
  $("backToSignIn2").addEventListener("click",()=>showAuth("signin"));
  $("customerForgotForm").addEventListener("submit",async e=>{
    e.preventDefault();pending.email=String(new FormData(e.currentTarget).get("email")||"").trim().toLowerCase();
    try{const r=await auth.forgetPassword.emailOtp({email:pending.email});if(r.error)throw new Error(r.error.message||"Could not send reset code.");$("customerResetForm").dataset.email=pending.email;showAuth("reset");message("Password reset code sent to "+pending.email+".");}
    catch(err){message(err.message);}
  });
  $("customerResetForm").addEventListener("submit",async e=>{
    e.preventDefault();const d=new FormData(e.currentTarget);
    try{const r=await auth.emailOtp.resetPassword({email:e.currentTarget.dataset.email||pending.email,otp:String(d.get("otp")||""),password:String(d.get("password")||"")});if(r.error)throw new Error(r.error.message||"Password reset failed.");e.currentTarget.reset();showAuth("signin");message("Password reset. Sign in with your new password.");}
    catch(err){message(err.message);}
  });
  $("authShowSignIn").addEventListener("click",()=>showAuth("signin"));
  $("authShowSignUp").addEventListener("click",()=>showAuth("signup"));
  $("customerSignInForm").addEventListener("submit",async e=>{
    e.preventDefault();const d=new FormData(e.currentTarget);pending={email:String(d.get("email")).trim().toLowerCase(),password:String(d.get("password")),phone:"",name:""};message("Signing in…");
    try {
      const r=await auth.signIn.email({email:pending.email,password:pending.password});
      if(r.error) {
        if(/email.*(not|isn.t)\s*verified/i.test(r.error.message||"")){await auth.emailOtp.sendVerificationOtp({email:pending.email,type:"email-verification"});$("customerVerifyHint").textContent="Enter the verification code sent to "+pending.email+".";showAuth("verify");message("Verification code sent.");return;}
        throw new Error(r.error.message||"Sign-in failed.");
      }
      const s=await auth.getSession(),u=s.data?.user||r.data?.user;if(!u)throw new Error("Could not load your account session.");await loadDashboard(u);
    } catch(err){message(err.message);}
  });
  $("customerSignUpForm").addEventListener("submit",async e=>{
    e.preventDefault();const d=new FormData(e.currentTarget);pending={email:String(d.get("email")).trim().toLowerCase(),password:String(d.get("password")),phone:String(d.get("phone")).trim(),name:String(d.get("name")).trim()};message("Creating account…");
    try{const r=await auth.signUp.email({email:pending.email,password:pending.password,name:pending.name});if(r.error)throw new Error(r.error.message||"Sign-up failed.");$("customerVerifyHint").textContent="Enter the 6-digit email verification code sent to "+pending.email+".";showAuth("verify");message("Check your email for the verification code.");}
    catch(err){message(err.message);}
  });
  $("customerVerifyForm").addEventListener("submit",async e=>{
    e.preventDefault();const otp=String(new FormData(e.currentTarget).get("otp")||"").trim();if(!/^\d{6}$/.test(otp)){message("Enter the 6-digit code.");return;}message("Verifying email…");
    try{const v=await auth.emailOtp.verifyEmail({email:pending.email,otp});if(v.error)throw new Error(v.error.message||"Verification failed.");let s=await auth.getSession(),u=s.data?.user||s.data?.session?.user||v.data?.user;
      if(!u&&pending.password){const login=await auth.signIn.email({email:pending.email,password:pending.password});if(login.error)throw new Error(login.error.message||"Email verified. Please sign in.");s=await auth.getSession();u=s.data?.user||login.data?.user;}
      if(!u)throw new Error("Email verified. Please sign in to continue.");await loadDashboard(u);
    }catch(err){message(err.message);}
  });
  $("resendCustomerOtp").addEventListener("click",async()=>{try{const r=await auth.emailOtp.sendVerificationOtp({email:pending.email,type:"email-verification"});if(r.error)throw new Error(r.error.message);message("A new verification code has been sent.");}catch(e){message(e.message);}});
  $("customerSignOut").addEventListener("click",async()=>{try{await auth.signOut();activeUser=null;pending={email:"",password:"",phone:"",name:""};showAuth("signin");message("Signed out.");}catch(e){message(e.message);}});
  $("customerProfileForm").addEventListener("submit",async e=>{e.preventDefault();if(!activeUser)return;const d=new FormData(e.currentTarget);try{await api("/customer_profiles?user_id=eq."+encodeURIComponent(activeUser.id),{method:"PATCH",headers:{Prefer:"return=representation"},body:{full_name:String(d.get("full_name")||"").trim(),phone:String(d.get("phone")||"").trim()}});message("Profile saved. Phone verification is still required for order history.");await loadDashboard(activeUser);}catch(err){message(err.message);}});
  $("customerAfterSalesForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!activeUser)return;const d=new FormData(e.currentTarget);
    try{
      await api("/support_requests",{method:"POST",headers:{Prefer:"return=representation"},body:{user_id:activeUser.id,request_type:String(d.get("request_type")),order_number:String(d.get("order_number")||"").trim(),product_name:String(d.get("product_name")||"").trim(),serial_number:String(d.get("serial_number")||"").trim(),subject:String(d.get("subject")||"").trim(),message:String(d.get("message")||"").trim()}});
      e.currentTarget.reset();await loadAfterSales(await getProfile(activeUser),activeUser);message("Your after-sales request has been submitted for review.");
    }catch(err){message(err.message);}
  });
  $("customerAddressForm").addEventListener("submit",async e=>{e.preventDefault();if(!activeUser)return;const d=new FormData(e.currentTarget),isDefault=d.get("is_default")==="on";try{if(isDefault)await api("/customer_addresses?user_id=eq."+encodeURIComponent(activeUser.id)+"&is_default=eq.true",{method:"PATCH",body:{is_default:false}});await api("/customer_addresses",{method:"POST",headers:{Prefer:"return=representation"},body:{user_id:activeUser.id,label:String(d.get("label")||"Home").trim(),recipient_name:String(d.get("recipient_name")||"").trim(),phone:String(d.get("phone")||"").trim(),district:String(d.get("district")||"").trim(),address:String(d.get("address")||"").trim(),postal_code:String(d.get("postal_code")||"").trim(),is_default:isDefault}});e.currentTarget.reset();e.currentTarget.elements.label.value="Home";await loadAddresses(activeUser);message("Address saved.");}catch(err){message(err.message);}});
  $("customerAddressesList").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-address]");if(!b||!activeUser)return;try{await api("/customer_addresses?id=eq."+encodeURIComponent(b.dataset.deleteAddress)+"&user_id=eq."+encodeURIComponent(activeUser.id),{method:"DELETE"});await loadAddresses(activeUser);}catch(err){message(err.message);}});
  $("accountOpen")?.addEventListener("click",restore);
  restore();
}
