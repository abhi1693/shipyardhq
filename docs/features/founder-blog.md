# Founder blog

## Runtime

Apply the additive BlogPost migration with `npm run prisma:deploy` before updating the web app and worker. Run the existing Shipyard worker with `npm run worker`. It polls PostgreSQL every five seconds and processes one editorial step at a time per worker. A five-minute lease permits recovery after a worker exits. A single AI router request times out after four minutes.

Set `AI_ROUTER` to a server-side bearer token with access to the selected pool or provider. For local development use `.env.local`. The worker sends system instructions and a separate JSON evidence message to `http://localhost:4501/v1/chat/completions`. For a remote router set `AI_ROUTER_URL` to the full HTTPS chat completions endpoint.

Set `AI_ROUTER_TARGET` on the worker and web app. The default target `pool/openai` sends `pool/openai/gpt-6.3-astra`. To use an individual connection, set `AI_ROUTER_TARGET=provider/personal` and the worker sends `provider/personal/gpt-6.3-astra`. Both routes must return the underlying model ID `gpt-6.3-astra`.

Enable structured output on the router with **Allow** or **Inherit** from an allowed configuration. The worker requests strict JSON Schema for both drafts and reviews and validates the JSON string in `choices[0].message.content` locally. **Block** returns HTTP 403. The worker never retries as free text. Failed drafts return to the interview for retry. Failed reviews go to the human queue.

Enable hosted web search and reasoning effort for the selected pool or provider. Research sends `web_search_options: {}` with `high` effort and requires 1–12 router-reported `web_search_calls`. The router removes the unsupported URI annotation for Codex. Shipyard validates HTTPS URLs, requires at least two distinct source hosts and checks that the interview questions are unique. A search count confirms activity only. It does not verify each citation.

Drafting uses `high` effort and review uses `xhigh`. Neither sends search options and both require a zero search count. Restart the worker after updating the router integration.

Set `BLOG_REVIEWER_CLERK_IDS` on the web app to a comma-separated list of trusted reviewers. Without a reviewer, escalations remain private until one is configured. Reviewers visit `/member/admin/blog` and cannot approve their own posts.

## Purchases and publication

A maker can redeem one [founder article](commerce.md) for a published product they own at `/member/blog`. Starting research consumes one unit. Unused purchases stay in the account and can be used across products. Research and drafting retries, editing and updating the article use the same unit.

Each product can start one new article and first publish one new article per rolling seven days. Edits still need review. An order hold or reversal blocks new work on that order and hides its articles. Archiving the product or suspending its owner also removes articles from public queries. Deleting the product cascades to its blog records.

The editor sends public product details, a topic and later the interview answers and draft to the external service. Only research may search the web. The public renderer receives approved text and a product byline. Research URLs and answers stay private. Users should only submit material they can share with the editor. Reviewers should check cited documents independently, verify claims and reject disguised promotion. The system cannot prove originality or guarantee indexing.

Every submission must pass the deterministic content rules. Fewer than half the distinct five-word phrases in common with the original draft triggers human review. All other submissions need an explicit clean verdict or a human decision. The last published snapshot remains visible during review. The first publication date is preserved on updates.

## Rollback

Roll the app and worker back together and retain the additive table to preserve drafts, review state and purchase history. Confirm that no running version reads the table before considering a separate data removal.
