# One-time services

Launching and relaunching are free. Visitors can compare placements and founder services at `/advertise`. The old `/pricing` address redirects here. Product pricing filters under `/pricing/[pricingModel]` still work. The private `/api/products` feed has been retired.

## Catalog and checkout

The cart drawer stores service IDs, offer versions and quantities in the browser. The buyer can combine services without selecting a product or date. Sign-in and onboarding are required to pay. The server looks up the prices and checks the current Dodo products at checkout. If a price or package changes, the buyer must review the updated cart.

Every offer starts in preview. These are initial settings, in USD, before applicable taxes.

| Service               | Price | Per purchase    | Capacity                                             |
| --------------------- | ----: | --------------- | ---------------------------------------------------- |
| Premium billboard     |  $149 | 7 days          | 1 in the homepage launch feed                        |
| Promoted listing      |   $19 | 7 days          | Up to 30 campaigns in rotation                       |
| Homepage spotlight    |   $49 | 7 days          | 3 adjacent placements                                |
| Category spotlight    |   $29 | 7 days          | 3 per category                                       |
| Keyword spotlight     |   $29 | 7 days          | 2 per tag                                            |
| Search priority       |    $9 | 7 days          | Up to 25 campaigns competing for one relevant result |
| Founder article       |   $49 | 1 article       | One new article per product every seven days         |
| Directory submissions |   $99 | 25 destinations | One unit per approved destination                    |

1. Apply `npm run prisma:deploy` and generate the Prisma client. Run the web app and the Shipyard worker from the same revision. The worker publishes scheduled launches and returns unreviewed campaigns that miss their start date.
2. Set `DODO_ENV` to `test_mode` or `live_mode` and supply the matching `DODO_API_KEY` and `DODO_WEBHOOK_SECRET` on the server. Use separate test and live databases. Set the app's public URL for the checkout return path.
3. In Dodo, configure one fixed-price, one-time USD product per service. Subscribe `/api/webhooks/dodo` to `payment.succeeded`, `refund.succeeded`, `dispute.accepted` and `dispute.lost`. Check the product IDs and webhook signing key for that environment.
4. An active administrator can configure prices, quantities, run lengths and capacities in `/member/admin/commerce`. Enter the provider product ID and enable each offer when ready. Disabled offers can be previewed in the drawer. Disabling sales preserves paid purchases.
5. Verify a test purchase and signed webhook before enabling live sales. Compare the order in Dodo to the member's balance. Use a separate staff account to test review.

The signed webhook and authenticated checkout return both retrieve a current receipt. Shipyard checks the session, order, buyer metadata, product quantities, currency, amount and payment state. A second delivery cannot issue duplicate units. Partial refunds pause the order and its services for staff review. The admin view lists these holds. There is no automatic allocation of a partial refund across services. A full refund or lost or accepted dispute reverses the order, stops delivery and closes uncompleted work. External submissions already made cannot be undone.

## Inline payment and GA4

Dodo renders the form and legal footer inside the cart drawer. Shipyard displays the order lines and updates tax and total from the provider breakdown in cents. A bank or wallet may still require authentication outside the drawer. Set the same Dodo mode at build time and runtime because the security policy allows the matching checkout and wallet origins.

Configure the same `GOOGLE_ANALYTICS_ID` and server-only `GOOGLE_ANALYTICS_API_SECRET` on the web app and worker. The browser reports placement promotion views and clicks, list and item views, selections, cart views and quantity changes, checkout starts and payment submission clicks. Shipping events do not apply to these digital services. The checkout request can carry the existing GA client and session identifiers. If unavailable, payment proceeds without server-side tracking.

For attributed live orders in production, receipt verification queues a purchase per order and a refund per successful Dodo refund ID. Full refunds include the original items. Partial USD refunds report the provider amount including any refunded tax because the receipt lacks a tax split or item allocation. The scheduled `commerce-analytics` worker checks every minute and retries failed requests for up to 71 hours. It clears delivered payloads and keeps event keys for duplicate suppression. HTTP success indicates delivery only. Check GA4 reports separately. An ambiguous network failure can cause repeat delivery.

Apply migration `20261219000000_commerce_analytics` before starting this revision. To roll back, stop the new worker and return both processes to the previous build. The nullable fields and queue may remain in place. Preserve pending events before dropping the table and the two GA columns.

## Redemption

Use `/member/purchases` to check balances and choose where to use each purchase. Units stay available until used, and keep the duration or quantity paid for. Each redemption locks the product and purchase records. Each active unit has one owner and one use.

Before deleting a product, cancel its upcoming ads and let active ads and paid directory work finish. Deletion checks these conditions under the same product lock used for redemption.

- **Advertising.** In `/member/campaigns`, pick an owned published product, an eligible target and an available UTC start date. The 84-day booking window opens two UTC days ahead. Purchasing does not reserve a date. Pending requests hold capacity during review. A different administrator approves or declines the creative. Cancellation before the start, decline or a missed review returns the unit. The report counts a view and click at most once per signed display token. Delivery does not guarantee a number of impressions.
- **Search.** The product must already appear among the organic matches. Matching uses the approved listing name, slug, tagline and keywords. Only one labeled result can be promoted and a competing brand's exact match keeps its place.
- **[Founder articles](founder-blog.md).** Start in `/member/blog`. Research uses a unit. Retries, editing and review stay with the same article.
- **[Directory submissions](directory-submissions.md).** A maker can save a list for free. Paid assistance requires explicit approval of the saved content and destinations. Staff submit manually, then record receipts or return unused units.

## Verification and recovery

For a layout check, open `/advertise` in Playwright at 1904 × 933 and 390 × 844. At the top, the statistics strip should end at the bottom of the viewport. The placements link should land just below the 64 px header. Check each placement, switch previews, and use the cart drawer to change quantities. On phones the steps and FAQ occupy separate views. Expanded answers, large text and short landscape screens should scroll freely.

To run the integration tests, point `COMMERCE_TEST_DATABASE_URL` at a disposable, freshly migrated local PostgreSQL database ending in `_test`, then run `npx vitest run tests/integration/commerce.test.ts`. The tests write fixtures and replace the Dodo client. They never create live orders.

To pause sales, disable offers. Preserve orders, uses, campaign history, approved articles and the audit log. The schema changes retire listing billing in a separate restricted schema. A previous app or worker cannot use the new launch tables. If a database rollback is required, stop both processes and reconcile orders and work since the backup before restoring a compatible database and app revision together.
