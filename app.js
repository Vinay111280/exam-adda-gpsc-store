import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// 1) Add your Supabase project URL and anon key here (Project Settings > API).
const SUPABASE_URL = "https://ryvzvxyuatyliwbubdhj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_HkmZGtQ7h-_VzBw90_fnXQ_SbmVu798";
const RAZORPAY_KEY_ID = "PASTE_RAZORPAY_KEY_ID";

const configured = !SUPABASE_URL.startsWith("PASTE_") && !SUPABASE_ANON_KEY.startsWith("PASTE_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let books = [], cart = [];

const $ = (s) => document.querySelector(s);
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(n);
const toast = msg => { const el=$("#toast"); el.textContent=msg; el.classList.remove("hidden"); setTimeout(()=>el.classList.add("hidden"),3200); };
const show = id => $("#"+id).classList.remove("hidden");
const hide = id => $("#"+id).classList.add("hidden");

document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hide(b.dataset.close)));
$("#year").textContent = new Date().getFullYear();
$("#cart-open").onclick=()=>{renderCart();show("cart-modal")};
$("#admin-open").onclick=()=>show("admin-modal");
$("#book-reset").onclick=()=>$("#book-form").reset();

async function loadBooks(){
  if(!configured){ books=[{id:"sample",title:"બ્રહ્માસ્ત્ર – Accountant & Auditor Special MCQ Bank",description:"27,500+ Topic-wise MCQs with detailed solutions. Update price, cover and stock from Admin.",price:499,stock:20,active:true,image_url:""}]; renderBooks(); $("#book-total").textContent="Demo preview"; return; }
  const {data,error}=await supabase.from("books").select("*").eq("active",true).order("created_at",{ascending:false});
  if(error){toast("Books load error: "+error.message);return} books=data||[];renderBooks();
}
function renderBooks(){
 $("#book-total").textContent=`${books.length} books`;
 $("#book-grid").innerHTML=books.length?books.map(b=>`<article class="book-card"><div class="cover">${b.image_url?`<img src="${esc(b.image_url)}" alt="${esc(b.title)}">`:`<div class="cover-placeholder">${esc(b.title)}</div>`}</div><div class="book-info"><h3>${esc(b.title)}</h3><p>${esc(b.description||"")}</p><div class="price">${money(b.price)}</div><button class="primary add-cart" data-id="${esc(String(b.id))}" ${Number(b.stock)<=0?"disabled":""}>${Number(b.stock)<=0?"Out of stock":"Add to Cart"}</button></div></article>`).join(""):`<p class="muted">No books available yet. Please check again soon.</p>`;
 document.querySelectorAll(".add-cart").forEach(btn=>btn.onclick=()=>addCart(btn.dataset.id));
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function addCart(id){const b=books.find(x=>String(x.id)===id);if(!b)return;const item=cart.find(x=>String(x.id)===id);if(item)item.qty++;else cart.push({...b,qty:1});renderCart();$("#cart-count").textContent=cart.reduce((n,x)=>n+x.qty,0);toast("Added to cart");}
function renderCart(){
 $("#cart-items").innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><span><b>${esc(x.title)}</b><br><small>${money(x.price)} × ${x.qty}</small></span><button data-remove="${esc(String(x.id))}">Remove</button></div>`).join(""):"<p class='muted'>Your cart is empty.</p>";
 $("#cart-total").textContent="Total: "+money(cart.reduce((n,x)=>n+x.price*x.qty,0));
 document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>String(x.id)!==b.dataset.remove);renderCart();$("#cart-count").textContent=cart.reduce((n,x)=>n+x.qty,0)});
 $("#checkout-start").disabled=!cart.length;
}
$("#checkout-start").onclick=()=>{if(!configured){toast("Connect Supabase and Razorpay keys to enable real checkout.");return;}hide("cart-modal");show("checkout-modal")};

$("#checkout-form").onsubmit=async e=>{
 e.preventDefault();if(!cart.length)return;
 const form=Object.fromEntries(new FormData(e.currentTarget).entries());
 const items=cart.map(x=>({book_id:x.id,qty:x.qty}));
 const btn=e.currentTarget.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Preparing payment…";
 try{
   const {data,error}=await supabase.functions.invoke("create-order",{body:{customer:form,items}});
   if(error)throw error;
   const options={key:RAZORPAY_KEY_ID,amount:data.amount,currency:"INR",name:"Exam Adda GPSC",description:"Printed book order",order_id:data.razorpay_order_id,
     prefill:{name:form.name,email:form.email,contact:form.phone},theme:{color:"#102b55"},
     handler:async response=>{
       const {data:verified,error:verifyError}=await supabase.functions.invoke("verify-payment",{body:{...response,order_id:data.order_id}});
       if(verifyError||!verified?.success){toast("Payment verification failed. Contact support before retrying.");return;}
       cart=[];$("#cart-count").textContent="0";renderCart();hide("checkout-modal");e.currentTarget.reset();toast("Payment successful! Order ID: "+data.order_id);
     }};
   const rzp=new Razorpay(options);rzp.on("payment.failed",()=>toast("Payment failed. Your order is not confirmed."));rzp.open();
 }catch(err){toast("Checkout error: "+(err.message||"Please try again"))}
 finally{btn.disabled=false;btn.textContent="Pay Securely";}
};

$("#login-form").onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const {error}=await supabase.auth.signInWithPassword({email:f.email,password:f.password});if(error){toast(error.message);return;}await refreshAdmin();};
async function refreshAdmin(){
 const {data:{user}}=await supabase.auth.getUser();
 $("#admin-login").classList.toggle("hidden",!!user);$("#admin-panel").classList.toggle("hidden",!user);
 if(user){await loadAdminBooks();await loadOrders();}
}
$("#logout").onclick=async()=>{await supabase.auth.signOut();refreshAdmin()};
$("#book-form").onsubmit=async e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));const payload={title:f.title,price:Number(f.price),description:f.description,image_url:f.image_url||null,stock:Number(f.stock),active:$("#book-form [name=active]").checked};
 const query=f.id?supabase.from("books").update(payload).eq("id",f.id):supabase.from("books").insert(payload);
 const {error}=await query;if(error){toast(error.message);return;}toast("Book saved");e.currentTarget.reset();await loadBooks();await loadAdminBooks();
};
async function loadAdminBooks(){
 const {data,error}=await supabase.from("books").select("*").order("created_at",{ascending:false});if(error)return;
 $("#admin-books").innerHTML=(data||[]).map(b=>`<div class="admin-row"><span><b>${esc(b.title)}</b> · ${money(b.price)} · Stock ${b.stock}</span><button data-edit="${b.id}">Edit</button></div>`).join("")||"No books yet";
 document.querySelectorAll("[data-edit]").forEach(btn=>btn.onclick=()=>{const b=data.find(x=>x.id===btn.dataset.edit);const f=$("#book-form");for(const k of ["id","title","price","description","image_url","stock"])f.elements[k].value=b[k]??"";f.elements.active.checked=b.active;window.scrollTo({top:$("#book-form").getBoundingClientRect().top+window.scrollY-90,behavior:"smooth"})});
}
async function loadOrders(){
 const {data,error}=await supabase.from("orders").select("id,customer_name,phone,total_amount,status,created_at").order("created_at",{ascending:false}).limit(100);
 if(error){$("#admin-orders").textContent=error.message;return;}
 $("#admin-orders").innerHTML=(data||[]).map(o=>`<div class="admin-row"><span><b>${esc(o.id)}</b><br>${esc(o.customer_name)} · ${esc(o.phone)} · ${money(o.total_amount)} · ${esc(o.status)}</span><small>${new Date(o.created_at).toLocaleDateString("en-IN")}</small></div>`).join("")||"No orders yet";
}
if(configured){supabase.auth.onAuthStateChange(()=>refreshAdmin());}else{$("#admin-login").innerHTML="<p class='muted'>Configure Supabase keys in app.js to activate admin login.</p>";}
loadBooks();$("#cart-count").textContent="0";
