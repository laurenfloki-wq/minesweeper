/**
 * Trade subscription tiers (Section 8.3). Flat subscriptions ONLY - no
 * per-lead charges anywhere (Non-Negotiable 1). Prices are config-driven
 * placeholders until Stripe products are created at the launch gate; the
 * Stripe price ids come from env (STRIPE_PRICE_PRO / STRIPE_PRICE_FEATURED).
 */
export interface SubscriptionTier {
  id: "free" | "pro" | "featured";
  name: string;
  priceLabel: string;
  monthlyPriceCents: number;
  features: string[];
}

export const FREE_TIER_MONTHLY_RESPONSES = 2;

export const SUBSCRIPTION_TIERS: SubscriptionTier[] = [
  {
    id: "free",
    name: "Free",
    priceLabel: "$0/mo",
    monthlyPriceCents: 0,
    features: [
      "Directory listing",
      "Receive unlimited briefs",
      `Respond to ${FREE_TIER_MONTHLY_RESPONSES} briefs per month`,
    ],
  },
  {
    id: "pro",
    name: "Pro",
    priceLabel: "$49/mo",
    monthlyPriceCents: 4900,
    features: [
      "Unlimited brief responses",
      "Photo gallery",
      "Reply to reviews",
      "Profile analytics",
    ],
  },
  {
    id: "featured",
    name: "Featured",
    priceLabel: "$129/mo",
    monthlyPriceCents: 12900,
    features: [
      "Everything in Pro",
      "Category placement boost, clearly labelled Featured",
    ],
  },
];
