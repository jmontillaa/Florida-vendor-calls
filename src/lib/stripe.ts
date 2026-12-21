export type PaidPlan = "featured" | "newsletter_sponsor";

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function planPriceId(plan: PaidPlan): string | null {
  if (plan === "featured") return process.env.STRIPE_PRICE_FEATURED_LISTING?.trim() || null;
  return process.env.STRIPE_PRICE_NEWSLETTER_SPONSOR?.trim() || null;
}

/**
 * Stripe Checkout is intentionally not started in preview mode.
 * When STRIPE_SECRET_KEY and the matching price ID are set, a later launch
 * can create a Checkout Session here and redirect the organizer to Stripe.
 */
export function checkoutPreviewMessage(plan: string): string {
  if (stripeConfigured() && plan !== "free" && planPriceId(plan === "newsletter_sponsor" ? "newsletter_sponsor" : "featured")) {
    return "Your submission is saved. Stripe Checkout is configured and can be connected to this confirmation step at launch.";
  }
  if (plan === "free") {
    return "Preview mode — Stripe checkout connects at launch. Your free event submission is saved, and no card details were collected.";
  }
  return "Preview mode — Stripe checkout connects at launch. Your submission is saved, and no card details were collected.";
}
