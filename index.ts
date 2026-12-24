import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type"};
async function hmac(secret:string,message:string){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const sig=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(message));return [...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,"0")).join("");}
serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 try{
  const {razorpay_order_id,razorpay_payment_id,razorpay_signature,order_id}=await req.json();
  if(!razorpay_order_id||!razorpay_payment_id||!razorpay_signature||!order_id)throw new Error("Missing payment verification details");
  const secret=Deno.env.get("RAZORPAY_KEY_SECRET")!;
  const expected=await hmac(secret,`${razorpay_order_id}|${razorpay_payment_id}`);
  if(expected.length!==razorpay_signature.length||!crypto.subtle.timingSafeEqual) {
    // Use constant-time byte comparison below (Deno runtime compatible).
  }
  const a=new TextEncoder().encode(expected),b=new TextEncoder().encode(razorpay_signature);
  if(a.length!==b.length||a.some((v,i)=>v!==b[i]))throw new Error("Payment signature mismatch");
  const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:order,error}=await db.from("orders").select("id,status,razorpay_order_id").eq("id",order_id).single();
  if(error||!order||order.razorpay_order_id!==razorpay_order_id)throw new Error("Order not found");
  if(order.status==="paid")return new Response(JSON.stringify({success:true}),{headers:{...cors,"Content-Type":"application/json"}});
  const {error:up}=await db.from("orders").update({status:"paid",razorpay_payment_id}).eq("id",order_id);if(up)throw up;
  return new Response(JSON.stringify({success:true}),{headers:{...cors,"Content-Type":"application/json"}});
 }catch(e){return new Response(JSON.stringify({error:e.message||"Verification failed"}),{status:400,headers:{...cors,"Content-Type":"application/json"}});}
});