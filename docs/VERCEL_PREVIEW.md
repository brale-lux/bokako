# Vercel preview (test mode)

Pushing a branch other than `master` creates a preview deployment. bokako.com keeps serving `master`.
The preview uses the **same Supabase database** as your local site and Stripe **test mode**.
The GitHub repository is public, so pushed code is visible to anyone.

## 1. Before the first push: environment variables

Vercel → project `bokako` → Settings → Environment Variables. Tick **Preview only** for each.
Copy the values from `.env.local` yourself.

| Name | Note |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | |
| `SUPABASE_SERVICE_ROLE_KEY` | Mark as Sensitive |
| `ADMIN_EMAILS` | |
| `STRIPE_SECRET_KEY` | Test key (`sk_test_...`). Mark as Sensitive |

Do **not** add `NEXT_PUBLIC_SITE_URL` (the preview uses its own branch address) or `STRIPE_ALLOW_LIVE`.
`STRIPE_WEBHOOK_SECRET` comes in step 4.

## 2. Push

```
git push -u origin feature/ecommerce-v1
```

Open the deployment in Vercel and note the **branch** address (`bokako-git-...vercel.app`).
Always use that one: sign-in does not work from the per-deployment address.

## 3. Sign-in

Supabase → Authentication → URL Configuration → Redirect URLs: add `https://<branch-address>/**`.

## 4. Payments

1. If Vercel → Settings → Deployment Protection protects previews (Vercel Authentication), Stripe
   cannot reach the webhook. Create a **Protection Bypass for Automation** secret there.
2. Stripe (test mode) → Webhooks → add endpoint
   `https://<branch-address>/api/stripe/webhook?x-vercel-protection-bypass=<secret>`
   (omit the query if previews are not protected), with the events in [STRIPE_SETUP.md](STRIPE_SETUP.md).
3. Add that endpoint's signing secret as `STRIPE_WEBHOOK_SECRET` (Preview only), then **Redeploy**.
   Environment variable changes apply only to new deployments.

## 5. Check

Sign in, open `/admin`, buy a test product with card `4242 4242 4242 4242`, download it.
