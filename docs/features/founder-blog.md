# Founder blog

## Runtime

Apply the additive BlogPost migration with `npm run prisma:deploy` before updating the web app and worker. Run the existing Shipyard worker with `npm run worker`. It polls PostgreSQL every five seconds and processes one editorial step at a time per worker. A five-minute lease permits recovery after a worker exits. A single AI router request times out after four minutes.

Set `AI_ROUTER` to the worker’s bearer token. For local development use `.env.local`. The worker sends system instructions and a separate JSON evidence message to `http://localhost:4501/v1/chat/completions` using `pool/openai/gpt-6.3-astra` by default. Set `AI_ROUTER_POOL` on the worker and web app to select a different pool by name. The token needs access to that pool. The router returns the underlying model ID `gpt-6.3-astra` in the response. For a remote router set `AI_ROUTER_URL` to the full HTTPS chat completions endpoint. Keep the token server-side.

Enable structured output on the router with **Allow** or **Inherit** from an allowed configuration. The worker requests strict JSON Schema for both drafts and reviews and validates the JSON string in `choices[0].message.content` locally. **Block** returns HTTP 403. The worker never retries as free text. Failed drafts return to the interview for retry. Failed reviews go to the human queue.

Enable hosted web search and reasoning effort for the pool. Research sends `web_search_options: {}` with `high` effort and requires 1–12 router-reported `web_search_calls`. The router removes the unsupported URI annotation for Codex. Shipyard validates HTTPS URLs, requires at least two distinct source hosts and checks that the interview questions are unique. A search count confirms activity only. It does not verify each citation.

Drafting uses `high` effort and review uses `xhigh`. Neither sends search options and both require a zero search count. Restart the worker after updating the router integration.

Set `BLOG_REVIEWER_CLERK_IDS` on the web app to a comma-separated list of trusted reviewers. Without a reviewer, escalations remain private until one is configured. Reviewers visit `/member/admin/blog` and cannot approve their own posts.

## Entitlements and publication

The owner of a published product can start research at `/member/blog`. A one-time Pro grant covers one post. Pro recurring covers one new post for each current grant start date, which billing updates from the previous billing date on renewal. Extending grace or replaying the same billing window does not replenish the allowance. The database reserves the slot at creation. Unused slots do not accumulate. Research and drafting retries reuse the same slot.

Editing and publishing require an active Pro grant. Expiry preserves the approved version and pauses pending work. Archiving the product or suspending its owner removes the post from public queries. Deleting the product cascades to its blog records.

The editor sends public product details, a topic and later the interview answers and draft to the external service. Only research may search the web. The public renderer receives approved text and a product byline. Research URLs and answers stay private. Users should only submit material they can share with the editor. Reviewers should check cited documents independently, verify claims and reject disguised promotion. The system cannot prove originality or guarantee indexing.

Every submission must pass the deterministic content rules. Fewer than half the distinct five-word phrases in common with the original draft triggers human review. All other submissions need an explicit clean verdict or a human decision. The last published snapshot remains visible during review. The first publication date is preserved on updates.

## Rollback

Roll the app and worker back together and retain the additive table to preserve drafts, review state and allowance history. Confirm that no running version reads the table before considering a separate data removal.
