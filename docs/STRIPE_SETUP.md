# Stripe setup (test mode)

1. Run `supabase/migrations/20261126000004_checkout.sql` in the Supabase SQL editor.
2. In the Stripe Dashboard, in **test mode** (sandbox), copy the secret key (`sk_test_...`) into
   `STRIPE_SECRET_KEY` in `.env.local`. Never commit it or paste it into chat.
3. Install the Stripe CLI: `winget install Stripe.StripeCli`, then `stripe login`.
4. Forward events to the local site and leave the window open:

   ```
   stripe listen --forward-to localhost:3100/api/stripe/webhook
   ```

   Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET`, then restart the site.
5. In `/admin`: publish a file, set the price (creates the Stripe Price), set status to Published.
6. Buy with test card `4242 4242 4242 4242`, any future date and any CVC.

## Deployed endpoint

Add a webhook endpoint `https://<your-domain>/api/stripe/webhook` with these events and use its own
signing secret:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `charge.refunded`
- `charge.dispute.created`
- `charge.dispute.closed`

Keep test and live keys in separate Vercel environments.

## Access policy

| Stripe state | Order status | Download access |
|---|---|---|
| Paid | paid | yes |
| Waiting for async payment | pending | no |
| Async payment failed | failed | no |
| Fully refunded | refunded | revoked |
| Partially refunded | partially_refunded | kept |
| Chargeback open or lost | disputed | revoked |
| Chargeback won / early-warning inquiry | paid | yes |

Refunds are made in the Stripe Dashboard. If a webhook was missed, use **Re-sync** in `/admin/orders`.
A payment that never produced an order row cannot be re-synced there: resend its event from Stripe.

## Before live selling

- [ ] `supabase/migrations/20261213000005_withdrawal_consent.sql` applied.
- [ ] Order emails work (`RESEND_API_KEY`, `EMAIL_FROM`): they confirm the buyer's consent to immediate
      delivery. Without that confirmation EU/UK buyers keep their 14-day withdrawal right.
- [ ] VAT/OSS and tax behaviour confirmed with an adviser; Stripe Tax configured if used.
- [ ] Terms, privacy and refund pages reviewed; digital-content withdrawal consent wording decided
      (`legalReady` in `src/data/site.ts`).
- [ ] Business registration and Stripe account capabilities confirmed.
- [ ] Live webhook endpoint added; `STRIPE_ALLOW_LIVE=true` set in Production only.
- [ ] Test-mode IDs cleared before switching keys: set `customers.stripe_customer_id` to null and set each
      price again in `/admin` (test IDs do not exist in live mode). Prefer a separate database for testing.
