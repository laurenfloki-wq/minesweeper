import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

/**
 * Stripe subscription webhook (Section 8.3). Signature-verified; tier
 * changes are applied through the audited set_subscription_tier Postgres
 * function using the service role (the function is revoked from anon and
 * authenticated, so this route and admin tooling are the only paths).
 *
 * Tier mapping: the checkout session for a tier carries
 * metadata.trade_business_id and metadata.tier set by the (future) checkout
 * route; cancellations drop the business back to free.
 */
export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey || !webhookSecret || !supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "Billing is not configured." }, { status: 503 });
  }

  const stripe = new Stripe(secretKey);
  const signature = request.headers.get("stripe-signature");
  if (signature === null) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const applyTier = async (businessId: string, tier: "free" | "pro" | "featured", customerId: string | null) => {
    const { error } = await admin.rpc("set_subscription_tier", {
      p_business_id: businessId,
      p_tier: tier,
      p_stripe_customer_id: customerId,
    });
    if (error !== null) throw new Error(error.message);
  };

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const businessId = session.metadata?.trade_business_id;
        const tier = session.metadata?.tier;
        if (businessId !== undefined && (tier === "pro" || tier === "featured")) {
          await applyTier(businessId, tier, typeof session.customer === "string" ? session.customer : null);
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        const businessId = sub.metadata["trade_business_id"];
        if (businessId !== undefined) {
          await applyTier(businessId, "free", typeof sub.customer === "string" ? sub.customer : null);
        }
        break;
      }
      default:
        break;
    }
  } catch {
    // Signal Stripe to retry delivery.
    return NextResponse.json({ error: "Handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
