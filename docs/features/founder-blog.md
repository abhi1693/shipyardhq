# Founder blog

## Runtime

Apply the additive BlogPost migration with `npm run prisma:deploy` before updating the web app and worker. Run the existing Shipyard worker with `npm run worker`. It polls PostgreSQL every five seconds and processes one editorial step at a time per worker. A five-minute lease permits recovery after a worker exits. A single Codex request times out after four minutes.

Set `BLOG_CODEX_URL` to the external Codex app-server WebSocket endpoint and `BLOG_CODEX_TOKEN` to a dedicated project token on the worker. Use WSS outside a trusted private transport. The worker defaults to model `astra`. Operators can override the model identifier with `BLOG_CODEX_MODEL`. The service must support ephemeral threads, isolated permission profiles, structured output and live web search. Use a dedicated configuration without MCP servers. Shipyard does not run or provision Codex.

Set `BLOG_REVIEWER_CLERK_IDS` on the web app to a comma-separated list of trusted reviewers. Without a reviewer, escalations remain private until one is configured. Reviewers visit `/member/admin/blog` and cannot approve their own posts.

## Entitlements and publication

The owner of a published product can start research at `/member/blog`. A one-time Pro grant covers one post. Pro recurring covers one new post for each current grant start date, which billing updates from the previous billing date on renewal. Extending grace or replaying the same billing window does not replenish the allowance. The database reserves the slot at creation. Unused slots do not accumulate. Research and drafting retries reuse the same slot.

Editing and publishing require an active Pro grant. Expiry preserves the approved version and pauses pending work. Archiving the product or suspending its owner removes the post from public queries. Deleting the product cascades to its blog records.

The editor sends public product details, a topic and later the interview answers and draft to the external service. Only research may search the web. The public renderer receives approved text and a product byline. Research URLs and answers stay private. Users should only submit material they can share with the editor. Reviewers should check cited documents independently, verify claims and reject disguised promotion. The system cannot prove originality or guarantee indexing.

Every submission must pass the deterministic content rules. Fewer than half the distinct five-word phrases in common with the original draft triggers human review. All other submissions need an explicit clean verdict or a human decision. The last published snapshot remains visible during review. The first publication date is preserved on updates.

## Rollback

Roll the app and worker back together and retain the additive table to preserve drafts, review state and allowance history. Confirm that no running version reads the table before considering a separate data removal.
