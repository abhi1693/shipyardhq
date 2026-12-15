const checkoutMessages = new Map<string, string>([
  [
    "invalid_launch_date",
    "Choose an available launch date today or later (UTC).",
  ],
  [
    "already_scheduled",
    "This product already has a launch date. You can change it on the product page.",
  ],
  [
    "launch_changed",
    "This launch has changed. Refresh the product page to see its current date.",
  ],
  ["relaunch_unavailable", "Paid relaunches are currently unavailable."],
  [
    "relaunch_price_changed",
    "The relaunch price changed. Refresh the page to check the new price.",
  ],
  [
    "relaunch_required",
    "This product has used its free launch. Open the product page to book a paid relaunch.",
  ],
  [
    "promote_after_launch",
    "Promotions start immediately. Add a promotion once your listing is live.",
  ],
  ["invalid_plan", "Select an available plan and try again."],
  [
    "listing_unavailable",
    "This listing is no longer available. Return to Products and try again.",
  ],
  [
    "placement_price",
    "The billing price doesn’t match this offer. You haven’t been charged.",
  ],
  ["position_taken", "Your product already sponsors this placement."],
  ["choose_positions", "Select an available position for each sponsorship."],
  [
    "plan_not_configured",
    "This plan is unavailable for checkout. Choose a different plan.",
  ],
  ["checkout_init_failed", "Unable to start checkout. Please try again."],
  [
    "plan_already_paid",
    "This plan or placement is already active on your product.",
  ],
  [
    "subscription_payment_pending",
    "Finish your previous subscription payment before changing plans.",
  ],
  [
    "subscription_change_failed",
    "Unable to change your subscription plan right now.",
  ],
  [
    "subscription_portal_failed",
    "Unable to open the billing portal. Please try again.",
  ],
  [
    "plan_type_locked",
    "You can’t switch billing types while a paid plan is active.",
  ],
  [
    "publish_failed",
    "Unable to publish this draft. Refresh the page and try again.",
  ],
  ["must_publish", "Publish your listing before boosting."],
])

export function purchaseErrorMessage(error: string) {
  return (
    checkoutMessages.get(error) ?? "Something went wrong. Please try again."
  )
}
