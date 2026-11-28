/**
 * Single source of truth for plan names, prices and trial length.
 * Store products (App Store / Play) and Stripe prices must mirror these.
 */
export const TRIAL_DAYS = 14;

export const PLANS = {
  monthly: {
    id: "monthly",
    label: "Monthly",
    priceEur: 9.99,
    interval: "month",
    /** RevenueCat product identifiers (same on both stores) */
    storeProductId: "springnotes_monthly",
  },
  yearly: {
    id: "yearly",
    label: "Yearly",
    priceEur: 79.99,
    interval: "year",
    storeProductId: "springnotes_yearly",
    note: "Two months free",
  },
} as const;

export type PlanId = keyof typeof PLANS;

/** The one RevenueCat entitlement that unlocks the app. */
export const ENTITLEMENT_ID = "pro";
