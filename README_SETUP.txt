EXAM ADDA GPSC — PRINTED BOOK STORE
===================================

This is a starter website. The storefront preview works immediately, but real orders,
admin management and payments require the setup below. No COD is enabled.

A) FREE HOSTING
1. Create a GitHub account and a new public repository named exam-adda-gpsc-store.
2. Upload all files/folders from this ZIP to the repository.
3. Open Settings > Pages > Build and deployment > Deploy from a branch.
4. Select main branch and /(root), then Save. GitHub will provide a free pages.dev-style
   GitHub Pages URL: https://YOUR-USERNAME.github.io/exam-adda-gpsc-store/

B) SUPABASE FREE PROJECT
1. Create a project at https://supabase.com/
2. Open SQL Editor and run supabase/schema.sql.
3. Open Project Settings > API. Copy Project URL and anon/public key.
4. Paste them into app.js in SUPABASE_URL and SUPABASE_ANON_KEY.
5. In Authentication > Users, create your admin user. Keep its password private.
6. Important: For a production store, restrict admin access to your own user. The starter
   policy permits authenticated users to manage books/read orders; do not share admin
   sign-in. For stronger production hardening, add an admin allowlist policy.

C) RAZORPAY LIVE PAYMENT
1. Create/verify your merchant account at https://razorpay.com/ and complete KYC.
2. Add your bank account and obtain Test keys first. Never put the Key Secret in app.js.
3. Put the Key ID in app.js as RAZORPAY_KEY_ID.
4. Install Supabase CLI, log in and link your project:
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
5. Set server-side secrets (replace values; never share them):
   supabase secrets set RAZORPAY_KEY_ID=YOUR_KEY_ID RAZORPAY_KEY_SECRET=YOUR_KEY_SECRET
6. Deploy:
   supabase functions deploy create-order
   supabase functions deploy verify-payment
7. Test using Razorpay Test Mode before switching to Live keys.
8. Razorpay settles eligible successful payments to your verified bank account according
   to its settlement schedule, after applicable fees.

D) ADD BOOKS
1. Open your website and tap Admin.
2. Sign in with the Supabase admin account.
3. Add title, price in rupees, description, cover image URL, stock and visibility.
4. Upload cover images to a public image host or Supabase Storage and paste the public URL.

IMPORTANT BEFORE TAKING REAL ORDERS
- This starter is a foundation, not yet a fully audited production commerce system.
- Configure shipping charges, delivery zones, return/refund policy, privacy policy,
  terms, contact/support details and GST/invoice requirements as applicable.
- Add a payment webhook and reconciliation process before relying on live orders.
- Add inventory reservation/decrementing and duplicate-payment/idempotency safeguards.
- Test failed, cancelled, delayed and successful payments.
- Keep service-role and Razorpay secrets only in Supabase Edge Function secrets.
- Never accept a screenshot/claim as proof of payment; rely on server-side verification.
