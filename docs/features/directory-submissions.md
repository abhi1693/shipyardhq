# App submission directories

People can find a suitable listing, check its terms and submit on the destination site. Shipyard HQ appears in the catalog with the same review fields as other directories. Its action opens the current deployment’s `/member/products/add` form. Other submission actions open the recorded HTTPS destination in a new tab. Instructions, requests and email contacts have distinct labels.

Members can submit on their own for free or use [purchased submissions](commerce.md) to request help from staff. Staff perform the submission manually on the destination site. Shipyard does not log in to external mailboxes or submit through an automated agent.

## Member campaigns

An active, onboarded owner opens **Manage submissions** on a published product. The product page links to `/member/products/[slug]/submissions`. Choose **New campaign** to review directories, edit campaign-specific copy and save the selection. Only the current product owner who saved the campaign can manage it. Staff can access approved submission details in their work queue. Both member routes are private and excluded from indexing.

Automatic and manual refer to how members choose destinations. Both offer free routes, exclude Shipyard HQ, and prevent duplicate active or published destinations. Automatic selection preselects relevant matches once using product type, platform, category, keywords and directory requirements. Both modes let members select additional compatible free routes, including specialist directories. Account sign-ups and mandatory links or badges require explicit acknowledgement at review. These directories start unchecked. There is no directory count limit. Manual selection starts empty. Each mode remembers its own choices. Unchecking a directory leaves it out, and widening the filters never adds a directory automatically. An explicit DR minimum requires a score no more than 14 days old. The catalogue cannot prove all eligibility rules, so members see each guide’s eligibility and pricing notes at review.

Each save checks the current product and directory versions in a serializable transaction. The server issues a request ID when the form opens. An identical retry returns the original campaign. A stale selection requires a refresh. Product edits after saving do not change the recorded snapshot.

**Pending** means the member saved a selection. An inbox can be attached without granting permission to submit. Members can cancel a pending campaign until any work has started. Cancellation keeps the history and frees the selected directories.

To request assistance the owner approves the saved content and destinations. The server checks ownership, destination versions, eligibility, consent and balance together before it queues the targets. Each destination consumes one submission. Staff can claim a target in `/member/admin/commerce`, record a shareable HTTPS receipt on the directory's domain or skip a destination that cannot be submitted. Skipping returns the unit. A receipt records a submission. The directory decides whether to publish it.

## Campaign inbox

Choose **Add inbox** at review or on an untouched pending campaign. Use a dedicated inbox, an app password and a username if it differs from the address. Saving requires explicit permission to store the login. The owner can replace the login while the campaign is untouched and remove it even after work starts. The dashboard shows a masked address and UTC expiry. No login check or submission takes place.

- Set `SUBMISSION_MAILBOX_KEY_V1` on the web server to a separate random 32-byte key encoded as standard base64. Generate it once per environment, keep it stable across replicas and restarts, and store the local value only in the ignored `.env.local`. Never use a public environment variable or a billing or authentication key. The form stays available for directory selections if the inbox key is missing or invalid.
- Both the browser and the server action accept HTTP only when `NODE_ENV=development`, including on LAN hosts. Use dummy credentials over HTTP. Production requires HTTPS. See [OWASP transport guidance](https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html).
- The server stores the address, username and app password together in `SubmissionCredential` using AES-256-GCM with a fresh 12-byte nonce and 16-byte tag. Authenticated data binds the credential to its key version and reference, owner, product, campaign, mailbox and expiry. The key stays outside PostgreSQL. Only a masked hint and non-secret metadata are available to the dashboard. Campaign snapshots, request fingerprints, event payloads and worker jobs exclude the login. The web app has no credential reveal endpoint. See [OWASP cryptographic storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html).
- Each saved login expires after 30 days. The app immediately excludes expired logins from the active inbox view. Run the existing Shipyard worker with the updated job definitions. Its `expire-campaign-inboxes` task detaches expired inboxes every five minutes without reading the login or using the key. If the worker was offline, the next sweep catches up.
- Replacement, removal, cancellation and deletion of the campaign or product erase the old encrypted login, nonce, tag, key reference, key version and masked hint in the database transaction. Closing a campaign requires clearing `mailboxId` in the same update. Access audit entries survive until account deletion. Database backups follow their own retention schedule. Owners should also revoke the app password at the email provider. A future submission service must independently enforce expiry, revocation, access auditing and execution approval.

## Schema and rollback

The schema migration `20261218000000_submission_campaigns` adds 13 tables for campaigns, targets, progress, verification, proof, acceptance and account handover. `20261218000100_campaign_inboxes` allows one inbox per pending campaign without granting execution approval, restricts mailbox lifetime and adds transactional cleanup. These migrations require no directory seed changes.

Apply the database migrations before deploying the app and worker. To roll back the app, keep the additive schema and retain the cleanup worker for any saved inboxes. An older build cannot close a campaign with an attached inbox. Remove attached inboxes through the current owner flow before reverting that behavior. Preserve saved campaigns and never reset the database to roll back this feature.

## Set up the database

Point `DATABASE_URL` in `.env.local` at the intended PostgreSQL database. If present, `DIRECT_DATABASE_URL` takes precedence. Run from the project root.

```sh
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed:directories
```

The directory migration creates the tables, indexes and constraints only. Run the directory seed before the first build. The starter catalog in `prisma/seed.submission-directories.ts` contains 36 guides and dated Domain Rating measurements. The main, development and production seed commands also call it.

Rerunning the seed skips existing slugs and domains, including domains with a `www.` alias. It only records a rating for a guide created in the same transaction. Direct edits, paused or retired guides, publication dates and rating history survive a rerun. Retire a listing to keep it out of future seeds. Use the operator commands below for additions and corrections in each environment. Reserve migrations for schema changes.

- `SubmissionDirectory` owns the slug, host, visibility, audience, fees, submission steps, requirements, sources, link evidence, editorial copy and R2 object keys. Each host has one entry. A leading `www.` does not create a second identity.
- `SubmissionDirectoryRating` stores one observation per guide and UTC date, including the rating version. The database accepts scores from 0 to 100. Zero is valid.
- The verification date records the editorial source check. The publication timestamp records the first time a guide went public. Edits and pauses preserve that timestamp. A rating refresh does not change the editorial date.

## Add a guide without an admin panel

Run `npm run directories -- --help` for the available flags. Each write previews the proposed changes by default. Repeat the command with `--apply` to save. The following example uses a reserved example domain. Replace it with a real, reviewed listing before saving.

```sh
npm run directories -- add review \
  --name "Review" --domain review.example.org \
  --category launches --type saas --type api \
  --summary "Build and share new tools." \
  --eligibility "New projects." \
  --method form --submission-url https://review.example.org/new \
  --source-url https://review.example.org/help \
  --pricing free --price-note "Free to submit." \
  --link-note "No public statement." \
  --requirement Website --requirement Logo \
  --step "Enter your contact details." --step "Upload a logo." \
  --review "Editorial review." --verified-at 2026-12-17
```

A saved addition starts as a draft. Check the destination, conditions, pricing and publisher’s source in a signed-out browser. If a website lists instructions without a direct form, set `--instructions-only`. Use `--direct` to restore a direct action. An email entry should point to the official contact page. Cross-domain destinations produce a warning so the operator can check the form owner.

```sh
npm run directories -- list
npm run directories -- list --due
npm run directories -- show review
npm run directories -- edit review --instructions-only --apply
npm run directories -- edit review --guide-file ./review.md --apply
npm run directories -- publish review --apply
npm run directories -- pause review --apply
npm run directories -- retire review --apply
```

Use the status commands separately as needed. Only published entries appear publicly. Pause an inaccurate guide while correcting it, then publish it again. Retire a closed service to keep its history. To roll back an edit, use `show` before editing, save the prior field values and reapply them with `edit`. To roll back the feature, the previous app can run with the additive tables left in place. Keep those tables and their measurements when rolling back.

`list --due` shows published guides with source checks older than 90 days. Update `--verified-at YYYY-MM-DD` after a fresh review. The CLI rejects future dates, invalid URLs, duplicate entries and edits that change the host. For a new domain, retire the previous guide and create a new slug to keep the rating histories separate.

## Write the guide

Prepare a Markdown file outside the repository. The first block is a single `#` headline, the second is the search description and the rest is the article. Separate the blocks with blank lines. For the fictional listing above, `review.md` could start like this.

```md
# How to give a Review editor access to a new tool

Prepare a working example and check what a guest reviewer can open before sending the form.

## What can the editor try?

Open a sample project in a fresh browser profile. Follow the same link you plan to submit and make sure the example opens without access to your private workspace.

> For a diagram editor, share a duplicate of a sample diagram that the reader can change without affecting the original.

## When to use a pre-launch listing

If the only public page collects email addresses, check whether a [Shipyard pre-launch listing](/directories/shipyard-hq) fits the release instead.
```

Use `##` headings, paragraphs, emphasis, short blockquotes and links to other published guides in the form `[label](/directories/slug)`. Keep the headline and description on one line each. The editor command rejects HTML, off-site article links, missing guide references, self-links and duplicated copy. The source fields hold the official external URLs. If a linked guide becomes unavailable, the label remains readable without the link.

Before publishing, explain an eligibility decision, the submission process or a cost tradeoff that is specific to this site. Try an example that a reader can reproduce and identify it as an example. Confirm the price, review conditions and link evidence on the destination. The public pages use the same copy for the visible article, structured data and Markdown. There is no word-count target or guaranteed indexing outcome.

## Editorial fields

| Option            | Accepted values or behavior                                                             |
| ----------------- | --------------------------------------------------------------------------------------- |
| `--category`      | `launches`, `software`, `developer_tools`, `ai_tools`, `open_source`, `marketplaces`    |
| `--type`          | `saas`, `browser_extension`, `mobile_app`, `desktop_app`, `api`, `open_source`, `other` |
| `--pricing`       | `free`, `freemium`, `paid`, `unknown`                                                   |
| `--method`        | `form`, `account`, `repository`, `email`                                                |
| `--reciprocal`    | `required`, `optional`, `none`, `unknown`                                               |
| `--link-type`     | `dofollow`, `nofollow`, `conditional`, `sponsored`, `unknown`                           |
| `--link-evidence` | `example`, `policy`, `free_plan`, `unknown`                                             |
| `--guide-file`    | Path to the Markdown source. Original copy is required to publish.                      |
| `--logo-file`     | Local image to fit inside a transparent square. A missing logo uses the fallback icon.  |
| `--cover-file`    | Optional local image for the guide and its social preview.                              |

Repeat `--type`, `--step` and `--requirement` for multiple values. An edit replaces each supplied list in full and keeps omitted fields. Use `--logo-file=`, `--cover-file=` or `--link-source-url=` to clear an optional field. The submitted fields must still form a valid guide.

Record a known link type only with `--link-source-url` and evidence. A single observed link is an `example`. Use `policy` for explicit terms and `free_plan` only for documented free-tier terms. Only a free or freemium listing with explicit free-plan evidence for a followed link qualifies for the free dofollow collection. Optional badges qualify for the no-link-back collection. Unconfirmed terms do not qualify.

## Upload and move images

Use the project's R2 client. Set `R2_BUCKET`, `R2_ENDPOINT`, `R2_PUBLIC_BASE_URL`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` for the intended environment in `.env.local`. Use a public HTTPS base URL without query parameters. Public pages need only that base URL to display the images. Keep the storage credentials with the operator.

```sh
npm run directories -- edit review --logo-file ./mark.png --cover-file ./cover.jpg
npm run directories -- edit review --logo-file ./mark.png --cover-file ./cover.jpg --apply
npm run directories:media -- --check
```

A preview decodes and resizes the files locally. Use a still PNG, JPEG, WebP or AVIF of at most 10 MB and 25 megapixels. Choose a high-resolution square logo, ideally at least 128 × 128. Logos retain their proportions on a 128 × 128 transparent canvas. They occupy 38–52 CSS pixels. Supply a full-width cover at 1200 × 630 or larger with the subject near the center. The uploader center-crops it to 1200 × 630 and builds 640 × 336 and 320 × 168 variants for smaller screens. All outputs are WebP. Without a custom cover the social preview uses the guide title and shared editorial artwork.

On `--apply`, the command reuses existing objects or uploads new ones. It downloads and compares the public bytes before saving the new database references. Filenames use the normalized image’s SHA-256 digest. Previous objects stay intact so an old listing can still render. Reapply the previous source image to roll back a change. If a write fails, correct the underlying issue and rerun the same command.

### Populate another bucket

The seed contains portable object keys. To provision a new environment, export from an environment with the images, transfer the archive separately from the repository and run the restore after migrating and seeding the destination. The initial catalog has 36 logo files and three shared covers. A backup stores the 39 normalized originals. Restore rebuilds the six smaller variants.

```sh
# Source environment. Choose a new local folder.
npm run directories:media -- --export /tmp/shipyard-media --apply

# Destination environment. Use the folder containing directories/logos and directories/covers.
npm run directories:media -- --from /tmp/shipyard-media
npm run directories:media -- --from /tmp/shipyard-media --apply
npm run directories:media -- --check
```

The media command uses only the keys referenced by the current database and the shared artwork. It validates original checksums and dimensions, never changes database rows and never deletes existing objects. A backup of the initial catalog does not include images added later.

## Refresh Domain Rating

The public pages read PostgreSQL. Only the operator command calls the [free Ahrefs endpoint](https://docs.ahrefs.com/en/api/reference/public/get-domain-rating-free). Set `AHREFS_API_KEY` in `.env.local` for live lookups. Keep the key server-side. The linked “Domain Rating by [Ahrefs](https://ahrefs.com/)” credit belongs next to the displayed data under the [rating license](https://ahrefs.com/legal/domain-rating-license).

```sh
npm run directories:refresh-dr
npm run directories:refresh-dr -- --missing
npm run directories:refresh-dr -- --slug shipyard-hq --apply
npm run directories:refresh-dr -- --apply
```

Preview mode makes no API requests. A full refresh checks published entries without a measurement today. A single slug can also target a draft. The `--missing` mode includes missing or expired scores. The command retries transient errors and retains prior measurements on failure. It stops the batch on authorization failures or a persistent rate limit.

The application marks scores older than 14 days as stale. After 30 days they no longer count toward the table, chart, filters or highest-rated collection. Guide history can show up to 12 measurements. Run the refresh manually when needed.

## Public pages and checks

- `/directories` compares all published destinations and links to guides and curated collections. A published product’s member page can preselect its product type.
- `/directories/collections/free-dofollow` illustrates a curated collection. Only nonempty collections have a page. Transient search, sorting and filter combinations retain the clean canonical URL.
- `/directories/shipyard-hq` illustrates a guide. Visible eligibility, fees, instructions, sources, authorship and dates support the structured article, steps and answers.
- `/sitemap-main.xml` lists public HTML URLs. Each has a Markdown alternate such as `/directories/shipyard-hq.md`, also available with `Accept: text/markdown`. Markdown responses carry `X-Robots-Tag: noindex`. Check `/llms.txt` for discovery guidance.
- Inspect the HTML canonical link, JSON-LD and 1200 × 630 share image. The catalog uses a 60-second server revalidation window. Existing HTML, image and sitemap caches can outlive that window. An edit or new slug with existing assets does not require a new application build.

Run the focused checks with `npx vitest run tests/unit/submission-*.test.* tests/unit/product-markdown-cache.test.ts tests/unit/sitemap.test.ts`. The migration tests use a disposable PostgreSQL-compatible database.
