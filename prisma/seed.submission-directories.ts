import { pathToFileURL } from "node:url"
import type {
  PrismaClient,
  SubmissionDirectory,
  SubmissionDirectoryRating,
} from "@/lib/vendor/prisma/client"

// Bootstrap snapshot only. Edit live guides with "npm run directories -- edit".
// Dates describe the original source checks and Ahrefs observations, even when
// these rows are installed on a subsequent day.
const verifiedAt = new Date("2026-12-17T00:00:00Z")
const measuredOn = new Date("2026-12-17T00:00:00Z")
type Starter = Omit<
  SubmissionDirectory,
  "status" | "cover" | "verifiedAt" | "publishedAt" | "createdAt" | "updatedAt"
> & { rating: number }

const catalog: Starter[] = [
  {
    slug: "aitoolnet",
    name: "Aitoolnet",
    domain: "www.aitoolnet.com",
    logo: "directories/logos/6ddad15a4b44addb885488eaad3f3342fcd4b969bdb90156bf7d8555f601b1c9.webp",
    category: "ai_tools",
    productTypes: ["saas", "api", "desktop_app", "mobile_app"],
    summary: "Suggest an AI product for a multilingual tool catalog.",
    headline: "Submit an AI product to Aitoolnet’s free queue",
    searchDescription:
      "Choose a category, describe your AI tool and allow 30 to 60 days for Aitoolnet’s free review.",
    article: `## A tool, a collection or a newsletter?

A site can write about AI every day and still fall outside Aitoolnet’s submission criteria. An email digest of prompts is an example. If that publisher also builds a working prompt evaluator, submit the page where someone can run the evaluator. A reviewer should be able to reach the actual tool without subscribing to the newsletter first.

Start the description with the product name as requested by the form. Give the reader a concrete input and output. This example uses a fictional product.

> “BriefLens compares two versions of a brief and highlights changes in dates, deliverables and budget. Paste both drafts to see a side-by-side review.”

## Which review estimate should you plan around?

The free option shows 30 days, while the publisher’s FAQ allows a longer queue of 30 to 60 days. For a campaign with a fixed start, leave room for the longer estimate. A faster review and a featured placement are different purchases. Check the service selected on the final screen before confirming, particularly if the launch budget is zero.`,
    eligibility:
      "Aitoolnet accepts working AI tools. It excludes newsletters and directories, even those that cover AI.",
    submissionUrl: "https://www.aitoolnet.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://www.aitoolnet.com/submit",
    method: "form",
    pricing: "freemium",
    priceNote:
      "The basic route is free. A $9.90 fast track and separate featured placements are available.",
    linkType: "dofollow",
    linkEvidence: "free_plan",
    linkNote:
      "The publisher lists a followed link among the benefits of its basic free submission. Check the live page after approval.",
    linkSourceUrl: "https://www.aitoolnet.com/submit",
    reciprocal: "none",
    requirements: [
      "Tool name, website, category and email",
      "Pricing model and a short explanation",
      "One or two paragraphs describing the product",
    ],
    steps: [
      "Search for your product before starting a new entry.",
      "Choose the free option, pick a category and start the description with your product name.",
      "Check the selected service and submit the form. Use the contact email for corrections.",
    ],
    review:
      "The plan says 30 days, while the FAQ allows 30–60 days for the queue. Allow up to two months for a free review.",
    rating: 56,
  },
  {
    slug: "alternativeto",
    name: "AlternativeTo",
    domain: "alternativeto.net",
    logo: "directories/logos/081a8c0c05f222be068ff3588f1c356b8aaedd20e69cdcdf659283a8833711dd.webp",
    category: "software",
    productTypes: [
      "saas",
      "mobile_app",
      "desktop_app",
      "browser_extension",
      "open_source",
    ],
    summary: "Help people compare your app with software they already use.",
    headline: "How to list your app on AlternativeTo",
    searchDescription:
      "Decide when to suggest a new app, edit an existing listing or add a missing comparison. See how to describe an alternative people can actually switch to.",
    article: `## Start with the app your customer would leave

A useful comparison starts with a task. Imagine someone who keeps a research archive in a desktop note editor. A browser bookmark manager may also have tags and search, yet it cannot replace that editor for a train journey without internet. Check where the other app runs, what data a person can bring over and which feature they would lose.

> Example comparison for a notes app. “Import a folder of Markdown notes, keep the original files on disk and search them offline on Windows or Linux. Shared workspaces are read-only.”

That last sentence helps a team rule the app out before spending an afternoon on a migration. Make the limitation visible alongside the overlap.

## The product exists but the comparison is missing

Open the incumbent’s page and use the option to add an alternative. You can select an existing application there. A missing connection between two pages is a different problem from a missing product page, so check both names before submitting. If the main distinction is that anyone can host and inspect the code, the [OpenAlternative guide](/directories/openalternative) covers the repository evidence to include.`,
    eligibility:
      "Best for a working app with a clear alternative. Start from the product it could replace and identify a task that works on the same platform.",
    submissionUrl: "https://alternativeto.net/faq/",
    instructionsOnly: true,
    sourceUrl: "https://alternativeto.net/faq/",
    method: "account",
    pricing: "freemium",
    priceNote:
      "Standard review is free. The optional priority fee appears after you complete the form and only changes your place in the queue.",
    linkType: "nofollow",
    linkEvidence: "policy",
    linkNote:
      "AlternativeTo normally marks website links nofollow. Editors can make exceptions. Priority review does not change the link.",
    linkSourceUrl: "https://alternativeto.net/faq/",
    reciprocal: "none",
    requirements: [
      "Verified email address",
      "Platforms, license, tags and a factual description",
      "Square icon, ideally at least 280 × 280 pixels",
    ],
    steps: [
      "Search for the app by name and URL. Edit an existing entry if one is already there.",
      "Sign in, verify your email and choose “Suggest new application” from the account menu.",
      "Describe a specific use case, choose the closest alternatives and select the standard queue unless you want paid review.",
    ],
    review:
      "The regular queue has no promised review date. Priority reviews usually take one or two business days and can take longer during busy periods.",
    rating: 82,
  },
  {
    slug: "appagg",
    name: "AppAgg",
    domain: "appagg.com",
    logo: "directories/logos/0cb9f1011014b9e3f967a102aa6f09d354636a8603a88941c48cac7c103e60a5.webp",
    category: "marketplaces",
    productTypes: ["mobile_app", "desktop_app"],
    summary: "Add or update an app using its existing store page.",
    headline: "Add or refresh a store listing on AppAgg",
    searchDescription:
      "Use an existing store URL to create or update an AppAgg entry. Check the correct app ID, region and edition before requesting a refresh.",
    article: `## Which address identifies the app?

Open the public store page a customer would use to install or buy the product. Copy the complete URL and compare the identifier with the release you maintain. An Android package name, an Apple store ID and a Steam application ID identify different records even when the product uses the same name everywhere.

For a game with a demo and a paid edition, check whether each has its own store address. Accidentally submitting the demo link can make a release appear free or show a limited feature set. Open the link from a signed-out window in a supported region to see the public title and price.

## When the imported details are wrong

Trace the error to its source. If the store still displays an old icon, correct the store record and wait until the public page shows the update. Then request a refresh using that same address. If the store is current and the index still differs, keep both URLs and a dated screenshot for a correction request.

An app still in private testing lacks the public store record this process needs. Consider a [beta application](/directories/betalist) if you already have an early-access page.`,
    eligibility:
      "For apps and games already available through a supported store. An independent landing page cannot replace a supported store URL.",
    submissionUrl: "https://appagg.com/add/",
    instructionsOnly: false,
    sourceUrl: "https://appagg.com/add/",
    method: "account",
    pricing: "free",
    priceNote:
      "The add and update form requires a registered account and shows no listing fee.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "AppAgg imports data from a store listing. A direct link to your own website is not established.",
    linkSourceUrl: null,
    reciprocal: "none",
    requirements: [
      "Registered AppAgg account",
      "Public page on a supported app or game store",
      "Correct regional URL for the listing",
    ],
    steps: [
      "Find the product on AppAgg to check whether you need an update or a new entry.",
      "Sign in and paste the full store link in the add form.",
      "Submit the URL and check the imported details against the original store page.",
    ],
    review:
      "The index fetches details from the store. Correct upstream errors at the store before requesting a refresh.",
    rating: 55,
  },
  {
    slug: "betalist",
    name: "BetaList",
    domain: "betalist.com",
    logo: "directories/logos/fb9d576fbc990885158a43d6888da460b137119f8818a81a67d84643ef8adf91.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "api"],
    summary: "Reach early adopters before or shortly after launch.",
    headline: "Is a paid BetaList submission right for your beta?",
    searchDescription:
      "BetaList charges for submissions. Assess your signup flow, compare launch timing and understand what happens to your payment if editors decline the startup.",
    article: `## What can an early adopter do today?

Visit the exact page you intend to submit from a signed-out browser. Give a colleague one minute to answer three questions. Who is the beta for? What can they try? When will they hear back? A request-access button that sends everyone to a generic contact form makes that last question surprisingly hard to answer.

For an invite-only invoice reader, offer a sample invoice and show the fields it extracts. Explain whether a signup opens the reader immediately or adds a name to the next batch of invitations. If you can only onboard five people this week, consider whether a newsletter placement fits your capacity.

## Put a value on one activated tester

For a hypothetical budget of $120 and a limit of $15 per activated tester, you need eight people to complete the first task. Count that task separately from email signups. Apply the calculation to the price shown at checkout. Use your own activation target and spending limit when you compare plans.

A declined application and a published feature that sends few visitors have different refund outcomes. If you need to validate the pitch before spending, try the free submission route on [Launching Next](/directories/launching-next).`,
    eligibility:
      "A fit for a new internet startup with a landing page where visitors can join a beta, request access or try the product. Established businesses should check the eligibility rules first.",
    submissionUrl: "https://betalist.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://betalist.com/help",
    method: "account",
    pricing: "paid",
    priceNote:
      "Every submission requires payment. The form shows the available prices at the final step.",
    linkType: "dofollow",
    linkEvidence: "policy",
    linkNote:
      "BetaList describes the visit link as followed. It routes visitors through a permanent redirect and adds referral parameters.",
    linkSourceUrl: "https://betalist.com/help",
    reciprocal: "unknown",
    requirements: [
      "Startup website and early access instructions",
      "Short pitch and a screenshot of the product",
      "Contact address for the submission decision",
    ],
    steps: [
      "Check the submission guidelines linked from the help page.",
      "Use the page where an early adopter can take the next step, then describe what they can try.",
      "Compare the plans at checkout and check the refund terms before paying.",
    ],
    review:
      "Editors select which startups to feature. BetaList says it refunds declined submissions automatically and banks can take 5–10 business days to post the refund.",
    rating: 77,
  },
  {
    slug: "chrome-web-store",
    name: "Chrome Web Store",
    domain: "chromewebstore.google.com",
    logo: "directories/logos/c8dcdaf5c19c8f9e2200d16f9c8cbbef5ea5b42ae63a90631bf450e8eda824ea.webp",
    category: "marketplaces",
    productTypes: ["browser_extension"],
    summary: "Publish a Chrome extension from a registered developer account.",
    headline: "Publish your first extension on the Chrome Web Store",
    searchDescription:
      "Separate the Chrome Web Store registration fee from extension review. Prepare the ZIP, permission explanations and privacy details for a first release.",
    article: `## Decide who will maintain the developer account

Choose an account your team can continue to access when the person preparing the first release changes roles. Record who handles verification, review messages and future updates. A developer account is an ongoing responsibility even if the registration charge occurs once.

Before uploading, extract the release ZIP into an empty folder and inspect the contents. Check the manifest version and icon files against the release you intended to submit. A package built from an older branch can look identical in a screenshot.

## Match each permission to a visible feature

For a tab organizer, draw a short path from clicking the toolbar icon to saving a group of tabs. Identify which page details the extension reads, what it stores, whether anything leaves the device and how a user can delete a saved group. Compare that description with the permissions and disclosures in the dashboard.

Try the flow from a new browser profile before writing the final instructions. If you also distribute on Firefox, keep separate screenshots and review notes for [Firefox Add-ons](/directories/firefox-addons). Each store has its own validation and publishing steps.`,
    eligibility:
      "For browser extensions that meet the store’s developer policies. Register before planning a release and use an account the team can maintain.",
    submissionUrl: "https://chrome.google.com/webstore/devconsole",
    instructionsOnly: false,
    sourceUrl: "https://developer.chrome.com/docs/webstore/register",
    method: "account",
    pricing: "paid",
    priceNote:
      "New developers pay a one-time account registration fee. This is an account cost rather than a fee for every extension.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The developer registration and publishing documentation does not promise an outgoing link attribute.",
    linkSourceUrl: null,
    reciprocal: "none",
    requirements: [
      "Registered developer account and email",
      "Extension ZIP and store artwork",
      "Privacy disclosures and test instructions",
    ],
    steps: [
      "Register through the developer dashboard and check the current fee.",
      "Create an item, upload the ZIP and complete the store listing, privacy and distribution sections.",
      "Test the package, confirm permissions are justified and submit the item for review.",
    ],
    review:
      "The store reviews submissions before publication. Monitor the dashboard for status changes and allow time for requested revisions.",
    rating: 100,
  },
  {
    slug: "devhunt",
    name: "DevHunt",
    domain: "devhunt.org",
    logo: "directories/logos/4ba9aa0dd7db9322de10f0e0a0d137d83367bba48301da1093e081cf4faa8b80.webp",
    category: "developer_tools",
    productTypes: ["api", "saas", "open_source", "desktop_app"],
    summary: "List a developer tool for free or book a launch week.",
    headline: "DevHunt tool listing or weekly launch?",
    searchDescription:
      "A free DevHunt page and a paid launch serve different goals. Prepare a reproducible developer demo and decide when a newsletter placement makes sense.",
    article: `## Let the first screenshot prove the tool works

Developers often need to know what changes in an existing project before they will install anything. Pick the smallest example that shows a result. For a dependency checker, put the two versions of a package file next to the warning it produces. Include the runtime version and a public sample project that requires no production credentials.

> Example tool description. “Review a dependency upgrade before merging. Run the checker against the sample lockfile to see the new packages, removed licenses and affected workspaces.”

A dashboard with a green checkmark loses the information a developer needs to judge the warning. Show one failure and the exact edit that clears it.

## Which week would you pay for?

Use the permanent page while you work out whether people can complete the demo. Watch where they leave the quickstart. Once it works for someone outside your team, choose a week when a maintainer can answer installation questions and fix broken setup instructions. If installation requires access to a GitHub repository, prepare the permissions explanation in the [GitHub Marketplace guide](/directories/github-marketplace) first.`,
    eligibility:
      "Use this for a product that helps developers build, deploy or maintain software. Include an example a developer can reproduce.",
    submissionUrl: "https://devhunt.org/submit",
    instructionsOnly: false,
    sourceUrl: "https://devhunt.org/faq",
    method: "account",
    pricing: "freemium",
    priceNote:
      "A permanent tool page is free. A scheduled launch costs $49 once and includes newsletter placement.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "Free pages carry a nofollow link. DevHunt says the link changes to dofollow with a paid launch.",
    linkSourceUrl: "https://devhunt.org/faq",
    reciprocal: "none",
    requirements: [
      "Signed-in account",
      "Tool name, website and description",
      "Logo and screenshots of the developer workflow",
    ],
    steps: [
      "Open the account area and add a tool.",
      "Show the command, API call or workflow that solves the developer’s problem.",
      "Save the free tool page. Choose a launch week only if you want the paid campaign.",
    ],
    review:
      "Publishing a listing and entering the weekly competition are separate decisions. Check available weeks before buying a launch.",
    rating: 71,
  },
  {
    slug: "f-droid",
    name: "F-Droid",
    domain: "f-droid.org",
    logo: "directories/logos/bd9bbf08f28563e6a25fa95348a4c69f8576ad41f9ce4ce2bcc339900e92f06a.webp",
    category: "open_source",
    productTypes: ["mobile_app", "open_source"],
    summary: "Request packaging for a free and open-source Android app.",
    headline: "Prepare an Android app for F-Droid packaging",
    searchDescription:
      "Review dependencies, test a build from a release tag and choose between an F-Droid packaging request and a contribution to fdroiddata.",
    article: `## A public repository is only the starting point

Take a clean checkout of the release you want distributed. Record the application ID, version, build command and source revision. Try the build without the files, keys or local configuration that are present on your development machine. The first error often tells you which piece of the process a contributor would otherwise have to reconstruct.

Inspect the dependencies of the release variant. A map screen might use a proprietary SDK even though the rest of a hiking app is open source. If you offer a separate build that uses a different map provider, document how to select that variant and which features change. Verify the licenses of bundled assets as well as code.

## Give a packager a reproducible starting point

A useful request tells the contributor exactly where to begin. Include the source repository, tag, license file and the steps that produce the intended variant. State what you tested on a device, especially if the app can run without an online service.

If you already maintain working build metadata, check the merge request path in the developer FAQ. Search by application ID first. Another contributor may already be working on packaging under a previous display name.`,
    eligibility:
      "Suitable for Android apps that can be built from available source using eligible dependencies. Review proprietary SDKs and binaries before requesting inclusion.",
    submissionUrl: "https://gitlab.com/fdroid/rfp/-/issues/new",
    instructionsOnly: false,
    sourceUrl: "https://f-droid.org/docs/FAQ_-_App_Developers/",
    method: "repository",
    pricing: "free",
    priceNote: "There is no listing fee for the community packaging workflow.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The developer FAQ covers inclusion and builds. It does not specify a link policy for app pages.",
    linkSourceUrl: null,
    reciprocal: "none",
    requirements: [
      "Public source repository and compatible license",
      "Buildable tagged release with reproducible instructions",
      "GitLab account to open a packaging request",
    ],
    steps: [
      "Check the inclusion policy and search existing requests for your application ID.",
      "If you can write the build metadata, use the fdroiddata merge request route in the FAQ.",
      "Otherwise file a packaging request with source, license and build details, then respond to questions.",
    ],
    review:
      "A packaging request needs a contributor and a successful build. A merge request with working metadata can shorten the process.",
    rating: 86,
  },
  {
    slug: "fazier",
    name: "Fazier",
    domain: "fazier.com",
    logo: "directories/logos/3104fbecab44c55c767b65163f67cb7e5a175bfde9127bd3de379ee75f120bf3.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app", "browser_extension"],
    summary: "Join a daily launch board with a badge on your site.",
    headline: "Fazier’s free launch and the badge requirement",
    searchDescription:
      "Check whether you can display the Fazier badge, how to test it on a public page and when a scheduled launch might justify paying for a different plan.",
    article: `## Who controls the page where the badge belongs?

The technical work may be a small change to a footer. Getting permission can take longer. A mobile app founder may control the store listing while a parent company owns the website. A plugin author may have only a marketplace profile. In either case, settle who can publish the change before you reserve time for a free launch.

If you use a site builder, publish the badge to the production domain and check the page without the editor open. Try the narrow mobile layout as well. A footer that collapses into a menu can make a badge hard to find. Follow the link once to confirm the destination.

## Separate the badge decision from the launch date

Write down the last day a feature would still be useful. A free review window that stretches past a conference makes a poor plan for announcing a live demo there. Check whether a paid option actually offers your date before upgrading. If your site cannot host a badge, [Product Watch](/directories/product-watch) offers a queue you can join without one.`,
    eligibility:
      "The free route works for founders who control their website. If you cannot edit its homepage or footer, review the paid options first.",
    submissionUrl: "https://fazier.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://fazier.com/submit",
    method: "account",
    pricing: "freemium",
    priceNote:
      "Free submissions require a linked Fazier badge. Paid tiers offer scheduling and can remove the badge requirement.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "The badge on your site is a separate requirement. Fazier advertises different outgoing link benefits by plan and ranking, including a followed link on its higher tier.",
    linkSourceUrl: "https://fazier.com/submit",
    reciprocal: "required",
    requirements: [
      "Product URL and concise pitch",
      "Permission to update your homepage or footer for the free plan",
      "Logo and a screenshot showing the product",
    ],
    steps: [
      "Compare the submission plans and select the free route if you can show the badge.",
      "Install the linked badge where Fazier requests it and confirm it is visible to visitors.",
      "Complete your listing and keep the badge in place for review.",
    ],
    review:
      "Fazier quotes up to 30 days for free review. Homepage selection is a separate editorial decision.",
    rating: 86,
  },
  {
    slug: "firefox-addons",
    name: "Firefox Add-ons",
    domain: "addons.mozilla.org",
    logo: "directories/logos/2e2163a17ed69a1af351267b55159397d13430a5df919141013d52166ad4e7da.webp",
    category: "marketplaces",
    productTypes: ["browser_extension", "open_source"],
    summary: "Publish a Firefox extension for users to find and install.",
    headline: "Publish a searchable listing on Firefox Add-ons",
    searchDescription:
      "Choose public distribution on addons.mozilla.org, prepare source and build notes for review and give Mozilla a way to test account-only features.",
    article: `## Signing and discovery solve different problems

Decide how a new user will find the extension. If you want a searchable page on Mozilla’s add-on site, choose distribution through that site in the Developer Hub. Self-distribution is useful when you plan to deliver the signed file yourself. It does not create the public listing described here.

A browser extension that ships from the same codebase as a Chrome build still deserves a Firefox test. Open the package in a fresh profile, invoke it from the toolbar and check how a user grants or declines any optional permissions. Update the screenshots if the controls differ.

## Write a reviewer walkthrough for restricted features

Imagine the add-on saves a web page to a team notebook. Prepare a test workspace containing sample data and describe the expected result.

> Example review note. “Open the sample page, choose Save to notebook and select the Research folder. The new entry should include a title, a link and the selected text.”

Provide sensitive test access only through Mozilla’s designated reviewer channel. Keep public copy focused on the task. Where a build step transforms your source, include the dependency versions and instructions needed to reproduce the uploaded archive.`,
    eligibility:
      "For extensions that run in Firefox. Select public distribution if you want a searchable listing. Signing a self-distributed extension alone will not add it to the directory.",
    submissionUrl:
      "https://addons.mozilla.org/en-US/developers/addon/submit/distribution",
    instructionsOnly: false,
    sourceUrl:
      "https://extensionworkshop.com/documentation/publish/submitting-an-add-on/",
    method: "account",
    pricing: "free",
    priceNote: "The listed add-on submission workflow has no publishing fee.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "Mozilla explains the distribution and review process without promising how links to your site are qualified.",
    linkSourceUrl: null,
    reciprocal: "none",
    requirements: [
      "Mozilla account linked to Add-ons",
      "Packaged extension and source package if required",
      "Listing copy, permissions information and reviewer instructions",
    ],
    steps: [
      "Open the Developer Hub and choose public distribution on addons.mozilla.org.",
      "Upload the archive and fix any validation errors. Supply source and build steps when required.",
      "Complete the listing, disclose data use and give reviewers a way to test restricted features.",
    ],
    review:
      "Passing automated validation is one step. Watch the Developer Hub and account email for review questions or required changes.",
    rating: 96,
  },
  {
    slug: "flathub",
    name: "Flathub",
    domain: "flathub.org",
    logo: "directories/logos/faabd18f3948541df39ca30e8b4207e96cbe8c7027a91a6a9551b60430a9f93e.webp",
    category: "marketplaces",
    productTypes: ["desktop_app", "open_source"],
    summary: "Distribute a Linux desktop application as a Flatpak.",
    headline: "Submit a Flatpak to Flathub for the first time",
    searchDescription:
      "Prepare a Linux app for Flathub review, test sandbox permissions and target the correct pull request branch. Learn where future package updates belong.",
    article: `## Test the installed Flatpak with a clean profile

A local build can find files, fonts and credentials that a new user will never have. Install the package, start with an empty profile and exercise the first task from beginning to end. For a photo editor, open an image outside the project folder, export a copy, quit and reopen that copy. Record which steps need access to files outside the sandbox.

Check the application ID in the manifest, desktop entry, icon and metadata. A renamed app can still carry its old identifier in one of those files. Explain any permissions a reviewer might reasonably question.

## Keep the first review in one pull request

Flathub uses the **new-pr** base branch for initial submissions. Check the destination in GitHub before opening the pull request. If you forked only the default branch, revisit the fork instructions in the official submission guide.

Push corrections to the branch already under review. The existing conversation and build results give reviewers context for each fix. When the app is accepted, record who will maintain its repository and update the manifest for the next upstream release.`,
    eligibility:
      "For maintainers who can build and support a Linux desktop package. A website alone cannot be listed. Check distribution rights for bundled software.",
    submissionUrl: "https://docs.flathub.org/docs/for-app-authors/submission",
    instructionsOnly: true,
    sourceUrl: "https://docs.flathub.org/docs/for-app-authors/submission",
    method: "repository",
    pricing: "free",
    priceNote:
      "The community submission workflow has no listing fee. You maintain the package and its updates.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The submission guide describes app metadata but does not specify how the store qualifies website links.",
    linkSourceUrl: null,
    reciprocal: "none",
    requirements: [
      "GitHub account and a unique application ID",
      "Flatpak manifest, desktop entry, icon and AppStream metadata",
      "A local build that installs and runs",
    ],
    steps: [
      "Check the application ID and naming rules before writing the manifest.",
      "Build and test locally, then follow Flathub’s instructions for a submission branch and pull request.",
      "Resolve automated checks and respond to the maintainers before the first release.",
    ],
    review:
      "Review and build times vary. Once accepted, maintain the application in its own repository instead of repeating the new app submission.",
    rating: 83,
  },
  {
    slug: "future-tools",
    name: "Future Tools",
    domain: "futuretools.io",
    logo: "directories/logos/12f47670a0004bcf7b41334782eca77e4f7aa3c1cce28b4ccee825f6754da854.webp",
    category: "ai_tools",
    productTypes: ["saas", "desktop_app", "mobile_app", "api"],
    summary: "Suggest an AI tool for an editor to try.",
    headline: "How to suggest an AI tool to Future Tools",
    searchDescription:
      "Choose a Future Tools category, explain which features are free and give an editor a short test they can repeat with a sample input.",
    article: `## Give the editor a test that takes one minute

A tool that turns recordings into notes could sit under several categories. Start with the output a user wants. Someone who needs a searchable transcript has a different problem from someone who needs the decisions from a meeting. Pick the primary task and show the output on the page you submit.

> Example suggestion. “Upload a short meeting recording and get an action list grouped by owner. Try the public sample to see how the tool marks tasks that have no assignee.”

Provide a recording made for the demonstration. Reviewers should be able to test the flow without sharing a private conversation or connecting a work calendar.

## Describe the paywall at the point it appears

Run the demonstration from a fresh account. If a person can preview the notes but must upgrade to download them, say so in the description. The pricing field concerns what that person pays to use the product. Keep a copy of the submitted URL and date so you can check the catalog before following up. For tools aimed at several languages, compare the submission options on [Aitoolnet](/directories/aitoolnet).`,
    eligibility:
      "A good fit when a reviewer can open your tool and see a specific result. Describe one task, its input and the output a new user gets.",
    submissionUrl: "https://futuretools.io/submit-a-tool",
    instructionsOnly: false,
    sourceUrl: "https://futuretools.io/faq",
    method: "form",
    pricing: "free",
    priceNote:
      "The suggestion form shows no submission fee. Its pricing field describes your product.",
    linkType: "unknown",
    linkEvidence: "example",
    linkNote:
      "The sample listing sends visitors through a Future Tools redirect. The final link treatment could not be confirmed.",
    linkSourceUrl: "https://futuretools.io/tools/claude",
    reciprocal: "none",
    requirements: [
      "Tool name and working URL",
      "Short description, category and pricing model",
      "Contact email",
    ],
    steps: [
      "Search the catalog for your tool to avoid a duplicate suggestion.",
      "Choose the category and pricing that users see when they visit your site.",
      "Enter your email and complete the human verification step. Newsletter signup is optional.",
    ],
    review:
      "Selection is editorial and replies are uncommon. The FAQ asks makers to wait at least one week before suggesting the tool again.",
    rating: 70,
  },
  {
    slug: "github-marketplace",
    name: "GitHub Marketplace",
    domain: "github.com",
    logo: "directories/logos/a203b9d32e62fae7ce2885eb1bda38325e7c24dac3568f37baf0fcad0a08fa53.webp",
    category: "developer_tools",
    productTypes: ["api", "open_source", "saas"],
    summary: "List an integration that extends a GitHub workflow.",
    headline: "List a GitHub App or OAuth app on GitHub Marketplace",
    searchDescription:
      "Choose the correct GitHub Marketplace publishing route, explain repository permissions and check which extra steps apply before selling a paid plan.",
    article: `## App installation or a workflow step?

A developer who installs an integration and selects repositories is following an app workflow. A maintainer who adds a reusable step to a workflow file is working with a GitHub Action. GitHub has a separate publishing process for Actions. The app listing described here accepts GitHub Apps and OAuth apps.

Consider a service that reports code coverage. It might ship a workflow action to upload a report and an app that comments on pull requests. Explain which component the developer needs first and whether the second component is optional. Give each installation path its own documentation link.

## Help an organization owner evaluate the request

Try installing on one test repository. For every permission shown on the consent screen, write down the feature that uses it. A clear explanation for a coverage app could read like this.

> “The app reads pull request changes to identify the files under review. It writes a check result so the team can see whether the new lines have test coverage.”

Describe the actual permissions your app requests. Confirm who can manage the listing and plan for publisher verification before offering paid plans. A separate [DevHunt page](/directories/devhunt) can show the workflow to developers who do not yet have installation rights.`,
    eligibility:
      "GitHub accepts GitHub Apps and OAuth apps for its app marketplace. Publish reusable workflow actions through the separate GitHub Actions process. A standalone site needs an actual integration to qualify.",
    submissionUrl:
      "https://docs.github.com/en/apps/github-marketplace/listing-an-app-on-github-marketplace/drafting-a-listing-for-your-app",
    instructionsOnly: true,
    sourceUrl:
      "https://docs.github.com/en/apps/github-marketplace/github-marketplace-overview/about-github-marketplace-for-apps",
    method: "account",
    pricing: "free",
    priceNote:
      "An app can be listed for free. Selling plans adds organization ownership and publisher verification requirements.",
    linkType: "dofollow",
    linkEvidence: "example",
    linkNote:
      "The example app links directly to its website and documentation without nofollow or sponsored attributes. This observation covers that listing only.",
    linkSourceUrl: "https://github.com/marketplace/codecov",
    reciprocal: "none",
    requirements: [
      "Eligible GitHub App or OAuth app and permission to manage it",
      "App branding, category and feature summary",
      "Installation, support and privacy URLs",
    ],
    steps: [
      "Open the app settings for the person or organization that owns it.",
      "Start the Marketplace draft and complete the description, links and plan details.",
      "Preview the installation flow, then submit the finished app listing for review.",
    ],
    review:
      "A draft remains private until you submit it. Allow time for approval and any additional checks for monetized apps.",
    rating: 97,
  },
  {
    slug: "indie-hackers",
    name: "Indie Hackers",
    domain: "www.indiehackers.com",
    logo: "directories/logos/ddc4eaa38b4d0be489f4d768b7672c50c7d2533354015397ec978570615b4cbb.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app"],
    summary: "Share the story behind a product and its milestones.",
    headline: "An Indie Hackers product profile worth following",
    searchDescription:
      "Choose what to share about revenue, early customers and product milestones. Turn a launch announcement into a question other independent makers can answer.",
    article: `## Pick a milestone that creates a useful conversation

A product page gives other founders the background they need when you ask for help. Describe the user, the recurring problem and the decision you face next. A founder reading about a subscription app built for accountants can give better onboarding advice if they know that the first task requires importing a client file.

Try publishing a small observation that another maker could challenge. Here is an illustrative update for that accounting app.

> “Seven people started the sample import. Two finished. The others stopped when the app asked them to map a tax column. Has anyone tried showing a completed example before asking for a real file?”

The numbers explain the problem, the proposed change is testable and there is a reason to return with a second update.

## Draw a boundary around public numbers

Agree with your cofounders on which metrics you can share. A single enterprise subscription in a narrow market may identify a customer even if you leave out its name. Consider describing a trend or a time range instead. Keep a private record of the calculation so future milestones use the same definition. For a date-specific product release, use a separate [Product Hunt launch](/directories/product-hunt).`,
    eligibility:
      "Best for independent makers who want to document progress and discuss decisions with other founders. A one-off promotional post is unlikely to start a useful conversation.",
    submissionUrl: "https://www.indiehackers.com/products/new",
    instructionsOnly: false,
    sourceUrl: "https://www.indiehackers.com/products/new",
    method: "account",
    pricing: "unknown",
    priceNote:
      "Sign in with a community account to check the current terms. We could not verify a fee or a free option on the public form.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The product form requires sign-in. We could not confirm a consistent link policy for product profiles.",
    linkSourceUrl: null,
    reciprocal: "unknown",
    requirements: [
      "Maker profile",
      "Public product website and short summary",
      "A milestone you are comfortable sharing",
    ],
    steps: [
      "Sign in to the account that should own the product.",
      "Look for an existing profile before adding a new one. Explain what you built and who uses it.",
      "Review what will be public, especially financial details, then share a milestone and a concrete question.",
    ],
    review:
      "There is no published turnaround for a feature. A product profile does not guarantee a spot in the community feed.",
    rating: 82,
  },
  {
    slug: "larklaunch",
    name: "LarkLaunch",
    domain: "larklaunch.com",
    logo: "directories/logos/3e86229cb237d263beab4dfa74e9833f24fdd216333df5e302e0dc89b23e09bc.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app"],
    summary: "Enter a weekly ranking with community and badge requirements.",
    headline: "LarkLaunch’s free checklist and the $1 badge skip",
    searchDescription:
      "See which community tasks remain after skipping the LarkLaunch badge, how the weekly board works and when a free listing can receive a followed link.",
    article: `## What does the small charge actually remove?

The pricing table separates the homepage badge from participation in the community. The free route lists five upvotes and two comments before launch. The one-time badge skip deals with the homepage placement. Budget time for the other steps if you choose it.

Use that time to try products in a nearby category. A useful comment on a scheduling tool could explain that the invite showed the correct time in the browser but a different time in the exported calendar. Mention which time zones you tested. Vote on tools you genuinely value and avoid arranging reciprocal votes.

## Read the live board and final result separately

A highlighted product can appear above the rest of the live board during a paid placement. LarkLaunch says votes determine the final standings. If you publish a result on your own site, wait for the completed week and identify which award the product actually earned.

For a comparison with another weekly board, [Smol Launch](/directories/smol-launch) also has a participation requirement but distinguishes its standard and verified free routes.`,
    eligibility:
      "Best for makers prepared to complete community steps before their launch. Check the current badge rules if you cannot change your homepage.",
    submissionUrl: "https://larklaunch.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://larklaunch.com/pricing",
    method: "account",
    pricing: "freemium",
    priceNote:
      "The free path includes a badge step. A $1 skip and paid placement options are listed separately.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "The free plan ties a followed link to a verified badge or a top-three result. Paid plans offer different terms.",
    linkSourceUrl: "https://larklaunch.com/pricing",
    reciprocal: "required",
    requirements: [
      "Account and public product URL",
      "Launch description and screenshots",
      "Access to your site for the badge step",
    ],
    steps: [
      "Open a launch draft and choose an available week.",
      "Complete the listed community steps and verify the badge for the no-cost route.",
      "Check the final charge and week before confirming the launch.",
    ],
    review:
      "Weekly standings determine awards. The free route is subject to the current queue and verification steps.",
    rating: 41,
  },
  {
    slug: "launchigniter",
    name: "LaunchIgniter",
    domain: "launchigniter.com",
    logo: "directories/logos/48878cf5fc58b1d6d33bb8e15444f7214a60fd0f8f9311cb9c505fc1bfc3f2e1.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app"],
    summary: "Launch on a weekly board after a homepage badge check.",
    headline: "Get a LaunchIgniter homepage badge verified",
    searchDescription:
      "Troubleshoot a missed LaunchIgniter badge check, prepare evidence for manual verification and plan for a change to your free launch week.",
    article: `## The badge is on the site. Why might a check miss it?

Start with the exact URL in the submission. A visitor could land on a regional page while you see the default homepage, or the root domain could redirect to a different host. Open a private window and follow the same route a reviewer will take. Check where the browser ends up.

For an app with separate marketing and dashboard domains, the signed-in dashboard footer is easy to confuse with the public homepage. Verify the badge before signing in. If it appears only after a cookie choice or a menu interaction, describe that behavior in the request for manual verification.

## What to send with a manual check

> Example note. “The submitted address redirects to our English homepage. The LaunchIgniter badge appears below Pricing in the public footer. I checked the page signed out on desktop and mobile today.”

Attach the exact public address and a screenshot if the verification process allows it. Keep private dashboard details out of the image. A verified badge resolves the placement question. Editorial review still determines whether the launch proceeds in your chosen week.`,
    eligibility:
      "For teams that can display the LaunchIgniter badge on a public homepage or pay to skip that step. A free slot can move after editorial review.",
    submissionUrl: "https://launchigniter.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://launchigniter.com/pricing",
    method: "account",
    pricing: "freemium",
    priceNote:
      "Free entries require a badge and review. Paid launches remove the badge requirement.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "Free launches get a followed link only if they finish in the top three for the week. The paid option advertises a lasting followed link.",
    linkSourceUrl: "https://launchigniter.com/pricing",
    reciprocal: "required",
    requirements: [
      "Product account and live website",
      "Description and launch artwork",
      "Permission to edit the homepage for a free launch",
    ],
    steps: [
      "Choose a week and prepare the product page.",
      "Add the required badge to your homepage for free review. Follow the manual verification instructions if the checker cannot read it.",
      "Submit the product and wait for confirmation before publicizing the date.",
    ],
    review:
      "Editors check free launches for quality and originality. The week may change if slots fill up.",
    rating: 76,
  },
  {
    slug: "launching-next",
    name: "Launching Next",
    domain: "www.launchingnext.com",
    logo: "directories/logos/92e15376bc04f55c46af2ad0856c23e670475c5ea5db58626012d0a5f8574f2c.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "api", "desktop_app"],
    summary: "Pitch a startup in a five to eight word headline.",
    headline: "Writing a Launching Next headline in five to eight words",
    searchDescription:
      "Work through a short startup pitch, choose what belongs in the description and check what the optional expedited review on Launching Next actually buys.",
    article: `## How much can seven words explain?

Start with the sentence you use on a sales call. Imagine the full pitch is “We help operations teams detect when a supplier bills them twice, even when the invoice numbers are slightly different.” The short headline has room for the detection task and its consequence.

> Seven-word example. “Catch duplicate supplier invoices before paying twice.”

The longer description can explain the matching logic, the accounting systems you support and what happens when two legitimate invoices look similar. A screenshot showing the two records side by side would make a good landing page for that headline.

## A faster decision has value only with a deadline

Suppose your team has reserved a day for onboarding new users. Expedited consideration may leave you with a quick decision and no published listing. Keep the onboarding day flexible unless you have confirmed exposure elsewhere. If the standard queue suits you, save the submission confirmation and track referrals from the eventual listing. A new company that needs a specific audience of beta users can also compare [BetaList’s paid review](/directories/betalist).`,
    eligibility:
      "For a side project, bootstrapped business or funded startup with a public website and an explanation that makes sense without a demo call.",
    submissionUrl: "https://www.launchingnext.com/submit/",
    instructionsOnly: false,
    sourceUrl: "https://www.launchingnext.com/submit/",
    method: "form",
    pricing: "freemium",
    priceNote:
      "The standard form is free. The optional $99 upgrade pays for consideration within one business day.",
    linkType: "nofollow",
    linkEvidence: "example",
    linkNote:
      "The website button on the example listing carries a nofollow attribute. Paid review does not promise a different link.",
    linkSourceUrl: "https://www.launchingnext.com/s/graphide-ci/204939/",
    reciprocal: "none",
    requirements: [
      "Startup name and URL",
      "Headline of 5–8 words and up to 2,500 characters of description",
      "5–10 comma-separated tags and a contact email",
    ],
    steps: [
      "Write a headline that names the outcome instead of repeating the product name.",
      "Complete the description, startup stage and marketing questions, then enter the contact details.",
      "Submit the form and skip the paid upgrade to remain in the standard queue.",
    ],
    review:
      "Editors review submissions daily and send an email if they publish yours. Expedited consideration does not guarantee publication.",
    rating: 58,
  },
  {
    slug: "mcp-so",
    name: "MCP.so",
    domain: "mcp.so",
    logo: "directories/logos/70c2d81b20410f357800219188d617daf17c5252458ba6f2f535545bd44579e7.webp",
    category: "developer_tools",
    productTypes: ["api", "open_source", "desktop_app"],
    summary:
      "Publish an MCP server, client or developer utility from its repository.",
    headline: "List an MCP server or client on MCP.so",
    searchDescription:
      "Choose the project type that matches your repository, check imported installation details and give developers a first task they can run safely.",
    article: `## What should someone install from this repository?

An MCP server exposes capabilities to a host. A client connects to servers. A repository that contains both can confuse someone who only wants to install one component. Point readers to the package they need, identify what runs locally and say which client you used to check the example.

For a documentation search server, a useful first task is to ask for the release note that introduced a specific setting. Include a small public documentation set and name the expected source file. A successful connection alone leaves the developer guessing whether the server can answer the question.

## Review the imported configuration as a new user

Compare the rendered command, package name and version with the current release instructions. Check that a personal path from a maintainer’s computer has not slipped into the example. Use placeholders for any required tokens and explain how to supply them outside the published file.

A project maintained in a monorepo deserves a second check after import. The root README may describe the whole family of packages. Verify that the public listing still leads to the documentation for the selected component before announcing it.`,
    eligibility:
      "Use the matching project type for your server, client, CLI or skill. The repository import needs a public README with accurate installation instructions.",
    submissionUrl: "https://mcp.so/submit",
    instructionsOnly: false,
    sourceUrl: "https://mcp.so/submit",
    method: "form",
    pricing: "paid",
    priceNote:
      "The form lists a $69 one-time standard package and a $99 launch package. Check the final amount for the chosen project type.",
    linkType: "dofollow",
    linkEvidence: "policy",
    linkNote:
      "The paid standard plan advertises a followed project link. Treat this as a placement claim, with no guarantee of a ranking change.",
    linkSourceUrl: "https://mcp.so/submit",
    reciprocal: "unknown",
    requirements: [
      "Public GitHub repository for a server submission",
      "README with a description and installation configuration",
      "Project name and budget for a listing",
    ],
    steps: [
      "Select the project type before entering the repository.",
      "Check the imported description and installation configuration against your current release.",
      "Compare the standard and promoted packages, then confirm the project and price.",
    ],
    review:
      "The standard package advertises immediate publication. Test the installation example on the published page.",
    rating: 74,
  },
  {
    slug: "open-source-alternative",
    name: "Open Source Alternative",
    domain: "opensourcealternative.to",
    logo: "directories/logos/e9a0af9a393d4af665af9953d21ba6ebed369e6b3126d49a3a0d3c3d4bc1ff76.webp",
    category: "open_source",
    productTypes: ["open_source"],
    summary: "Pair your open-source project with a commercial alternative.",
    headline: "Pair a project with a paid tool on Open Source Alternative",
    searchDescription:
      "Map an open-source project to the right commercial product, test the migration path and decide whether the directory’s long free queue fits your release.",
    article: `## Build the comparison from a migration

The form asks about both products. Choose a commercial tool you have enough information to compare fairly. A shared category is a starting point. The stronger test is whether someone could move a week of real work from one product to the other.

For a self-hosted survey tool, create a three-question form in each product. Add a conditional branch and export the responses. Can the open-source version preserve the question order, skip logic and column names? Document any rebuilding that a team would need to do.

> Example listing copy. “Host surveys on your own server and export responses as CSV. You can recreate branching forms in the editor. Existing form templates must be rebuilt.”

## Will the comparison still hold after the wait?

A long queue makes a roadmap promise particularly fragile. Use features from a tagged release and a documentation URL you intend to keep. Put a reminder in your release checklist to revisit the comparison if the commercial product changes plans or your project changes license. The similarly named [OpenAlternative](/directories/openalternative) has its own submission process and packages.`,
    eligibility:
      "Use this directory when a user can switch from a named proprietary product to your open-source project for a specific workflow.",
    submissionUrl: "https://opensourcealternative.to/submit",
    instructionsOnly: false,
    sourceUrl: "https://opensourcealternative.to/submit",
    method: "form",
    pricing: "freemium",
    priceNote: "Join the waitlist for free or pay $29 for a faster review.",
    linkType: "dofollow",
    linkEvidence: "example",
    linkNote:
      "The example project links directly to its website without a nofollow or sponsored attribute. This observation does not guarantee identical treatment on other listings.",
    linkSourceUrl: "https://opensourcealternative.to/project/grafana",
    reciprocal: "none",
    requirements: [
      "Project name, website and repository owner/name",
      "Name and website of the proprietary alternative",
      "Contact email",
    ],
    steps: [
      "Identify a commercial tool that solves the same problem.",
      "Fill in the two sets of product details and check that the repository is public.",
      "Choose the waitlist or the 48-hour review option.",
    ],
    review:
      "The form estimates at least six months for the waitlist. Paying for review does not guarantee a feature.",
    rating: 48,
  },
  {
    slug: "openalternative",
    name: "OpenAlternative",
    domain: "openalternative.co",
    logo: "directories/logos/91d6d0298ea93d36edf6ca1e9a433ad195797d4e76419bdc0197745d43415abc.webp",
    category: "open_source",
    productTypes: ["open_source"],
    summary: "Show which proprietary tool your open-source project replaces.",
    headline: "OpenAlternative listings for self-hosted software",
    searchDescription:
      "Show what users can run from a public repository, distinguish the community edition from hosted plans and compare OpenAlternative’s listing packages.",
    article: `## Which edition will a visitor actually install?

Open your repository from a logged-out window and follow the installation instructions for the latest stable release. Look for the first step that requires a hosted service, an API key or a paid license. A project can have a public repository while reserving team permissions, scheduled jobs or support for another edition.

For example, a self-hosted monitoring tool might include HTTP checks and email alerts in its community build. A team switching from a commercial service may also expect on-call rotation and SMS. Name which of those features are available in the package you are linking to.

## Read the package comparison as three decisions

First decide how soon the page needs to be live. Then decide whether you can use additional exposure while you have maintainers available. Finally, check the link terms for that package. Faster publication and a different link attribute are distinct benefits.

If your main goal is to get a desktop application into the hands of Linux users, [Flathub’s package review](/directories/flathub) solves a different part of the distribution problem. A comparison page can point those visitors to the resulting install instructions.`,
    eligibility:
      "For maintainers with a public repository and a clear comparison to a commercial tool. Explain the features available to someone switching today.",
    submissionUrl: "https://openalternative.co/submit",
    instructionsOnly: false,
    sourceUrl: "https://openalternative.co/submit",
    method: "account",
    pricing: "freemium",
    priceNote:
      "The free package joins the regular queue. Other packages offer faster publication or additional exposure.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "The package comparison lists nofollow for Free and Standard. Premium adds a followed link. Confirm the current package at submission.",
    linkSourceUrl: "https://openalternative.co/submit/dagu",
    reciprocal: "unknown",
    requirements: [
      "Account and public repository",
      "Project website and open-source license",
      "Names of commercial products it can replace",
    ],
    steps: [
      "Sign in and start a new tool submission.",
      "Check the project details and explain which commercial workflows are covered.",
      "Read the package comparison before choosing a review speed.",
    ],
    review:
      "The regular queue has no fixed date. Check the turnaround shown for your project before selecting an upgrade.",
    rating: 61,
  },
  {
    slug: "openhunts",
    name: "OpenHunts",
    domain: "openhunts.com",
    logo: "directories/logos/eeb3a07953b0c4c81688143ffd62c45051d7069a7486845bdfce42e9bc84e21a.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app"],
    summary: "Compete for a weekly launch spot and community votes.",
    headline: "Choosing a launch week on OpenHunts",
    searchDescription:
      "Compare waiting, adding a badge and reserving an OpenHunts week. Plan how to get useful product feedback over seven days and check the final standing.",
    article: `## A week gives you time to test a change

Pick one question that matters to the release. For example, can a new user of a survey builder publish a sample form without inviting a teammate? Point your listing at that task and have the person responsible for onboarding read the first responses.

At the beginning of the week, record the number of referred visitors who start a form and the number who finish. If several people get stuck at the invitation step, try making the skip option easier to find. Note the time of the change. The next visitors may come from a different audience, so treat any improvement as a reason to investigate further.

## When is a particular slot worth reserving?

Compare the live estimate with the week your team can answer questions. A badge might shorten the wait into a period when the maintainer is away. If your date is flexible, waiting can be the better choice. If the audience only has a day to try the offer, a daily board such as [StartupBase](/directories/startupbase) may fit the promotion more closely.`,
    eligibility:
      "For founders who want a week of discovery and can wait for a free slot. A short deadline may make the free queue unsuitable.",
    submissionUrl: "https://openhunts.com/projects/submit",
    instructionsOnly: false,
    sourceUrl: "https://openhunts.com/pricing",
    method: "account",
    pricing: "freemium",
    priceNote:
      "The weekly queue is free. A site badge can shorten the wait and the paid launch lets you choose a week.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "Free projects need a top-three finish for a followed link. The premium plan advertises one regardless of rank.",
    linkSourceUrl: "https://openhunts.com/pricing",
    reciprocal: "optional",
    requirements: [
      "Project website and account",
      "Short launch pitch and visuals",
      "Access to your website if you choose the badge shortcut",
    ],
    steps: [
      "Check the live queue on the pricing page.",
      "Add your project and select the free queue, badge option or paid week.",
      "Confirm the launch date and plan time to answer questions during the week.",
    ],
    review:
      "The pricing page shows the current wait. The featured week and the final ranking are separate outcomes.",
    rating: 75,
  },
  {
    slug: "product-hunt",
    name: "Product Hunt",
    domain: "www.producthunt.com",
    logo: "directories/logos/15a72f8dff0f5ab2567a1723d164b07fb127cd42efb300e6d7b6196bde6b0259.webp",
    category: "launches",
    productTypes: [
      "saas",
      "mobile_app",
      "desktop_app",
      "browser_extension",
      "api",
      "open_source",
    ],
    summary: "Launch a new product or a major update to a community of makers.",
    headline: "Build a Product Hunt launch page people can try",
    searchDescription:
      "Write a clear 60-character tagline, plan the gallery and give visitors a working first task. See what to check before scheduling a Product Hunt release.",
    article: `## What survives a glance at the leaderboard?

Product Hunt allows up to 40 characters for the product name and 60 for the tagline. Keep the name recognizable. Spend the tagline on what a person can do after clicking. For a tool that helps support agents reproduce browser bugs, try this line.

> “Turn a browser recording into a bug report.”

Now plan three gallery frames. The first shows the broken checkout that triggered a ticket. The second shows a recording with private fields masked. The third shows the steps to reproduce the problem in the engineering team’s issue tracker. The gallery has answered what the product does and which team should try it.

## Rehearse the first five minutes of the launch

Use the direct product URL from your draft on a device where you have never signed in. Check that the sample recording loads and the export works without a staff account. If the launch is an update, point returning users to the new part of the workflow.

Prepare a maker comment explaining one design decision. Asking which browser details a developer needs in a bug report gives early visitors a specific question to answer. Keep the person who owns the demo available for those first replies.`,
    eligibility:
      "A good choice if visitors can try something new on launch day. Pick a day when someone from the team can answer questions and help people get started.",
    submissionUrl: "https://www.producthunt.com/posts/new",
    instructionsOnly: false,
    sourceUrl:
      "https://help.producthunt.com/en/articles/17834537-4-build-your-product-page",
    method: "account",
    pricing: "free",
    priceNote:
      "Posting a launch is free. The launch editor does not require a paid advertising campaign.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The launch guide explains where to put your product URL. It does not promise a particular link attribute.",
    linkSourceUrl: null,
    reciprocal: "none",
    requirements: [
      "Personal account and direct product URL",
      "Name up to 40 characters, tagline up to 60 and description up to 500",
      "Square logo, ideally 240 × 240 px and no larger than 2 MB",
      "At least one gallery image, ideally 1,270 × 760 px",
    ],
    steps: [
      "Start a draft with the product URL. Check whether you are adding a new release to an existing product.",
      "Upload the logo and a gallery that shows the main workflow. Add the people who built it.",
      "Preview the page, prepare a maker comment with a specific question and choose a launch date.",
    ],
    review:
      "A scheduled post is separate from editorial featuring. Check your draft and launch date before announcing it to users.",
    rating: 92,
  },
  {
    slug: "product-watch",
    name: "Product Watch",
    domain: "productwatch.io",
    logo: "directories/logos/4e4d06572e6214747ce2759acc72cdc354f00f61230366c3b304325d5836d95c.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "browser_extension"],
    summary: "Join a daily launch queue or add a badge to skip the wait.",
    headline: "Product Watch’s free queue and badge shortcut",
    searchDescription:
      "Compare Product Watch’s standard queue, the optional footer badge and priority placement. Find out which link terms apply to a free listing.",
    article: `## A longer wait can work for an evergreen release

Suppose you are launching a free image compressor. The tool will still be useful in two months, but the introductory pricing on your homepage ends next Friday. Use a stable product URL in the listing and show a sample before-and-after image. A future visitor can repeat the task even after the promotion ends.

The free queue estimate on the pricing page is a planning reference. Record the actual date assigned to your product. If you are announcing an expiring offer, check the available priority options before including a deadline in the listing.

## Is it worth changing the footer?

Product Watch lists the followed link as part of the free tier. Its badge is a way to change the wait. A team that needs design approval for every third-party logo can therefore compare the cost of that work with the benefit of an earlier slot.

If your team cannot change the public site, staying in the regular queue is an option. [Fazier](/directories/fazier) has a different rule for its free submissions, which matters when you prepare both applications together.`,
    eligibility:
      "A good choice for founders who can wait for a launch slot or have access to the site footer. A paid pass is optional.",
    submissionUrl: "https://productwatch.io/pricing",
    instructionsOnly: false,
    sourceUrl: "https://productwatch.io/pricing",
    method: "account",
    pricing: "freemium",
    priceNote:
      "The free tier includes a permanent listing. You can wait in the queue, use the badge shortcut or buy priority.",
    linkType: "dofollow",
    linkEvidence: "free_plan",
    linkNote:
      "Product Watch advertises a followed link on its free tier. The badge changes the queue position.",
    linkSourceUrl: "https://productwatch.io/pricing",
    reciprocal: "optional",
    requirements: [
      "Product URL and founder account",
      "Screenshot and a short pitch",
      "Permission to edit the site if you want to skip the queue",
    ],
    steps: [
      "Select “Launch for free” on the pricing page.",
      "Complete the product details and choose whether to display the badge.",
      "Check the assigned date or confirm the badge is visible before planning the announcement.",
    ],
    review:
      "The pricing page describes a 60-day queue with a badge shortcut. Check the current estimate when submitting.",
    rating: 64,
  },
  {
    slug: "saashub",
    name: "SaaSHub",
    domain: "www.saashub.com",
    logo: "directories/logos/ae20d3dc8cc09d10fbc91f7beba72b4b8bcbfc374f76379c6cefa01e62405852.webp",
    category: "software",
    productTypes: ["saas", "mobile_app", "desktop_app", "api"],
    summary: "Get discovered by people comparing software alternatives.",
    headline: "Claim or submit a software listing on SaaSHub",
    searchDescription:
      "Search for an existing SaaSHub profile, check domain eligibility and explain pricing in terms a software buyer can compare with another product.",
    article: `## A rebrand can leave two versions of the same product

Search the current name, previous name and both domains. A listing that still shows an old logo can already have the comparisons a buyer uses to discover you. Check its website destination and ownership options before creating another profile. Keep evidence of the change handy, such as an announcement on the old domain.

If the product still opens to an email waitlist, the buyer cannot evaluate it yet. A beta-focused directory such as [BetaList](/directories/betalist) may be a better fit at that stage. Revisit SaaSHub once the product and a useful website are live.

## Make the entry price comparable

Two support tools can both advertise $15 a month and have very different costs. One might cover a shared inbox while the other charges per agent. For a team of five, that is the difference between $15 and $75 a month before extras.

State the billing unit, whether annual billing is required and the smallest plan that performs the task in your description. After verification, check the public comparison alongside a close competitor to catch misleading category or pricing choices.`,
    eligibility:
      "Best for live software on a dedicated domain. Waitlist-only pages and free hosting subdomains are among the exclusions. Mobile apps should have a useful website.",
    submissionUrl: "https://www.saashub.com/services/submit",
    instructionsOnly: false,
    sourceUrl: "https://www.saashub.com/services/submit",
    method: "form",
    pricing: "free",
    priceNote:
      "The ordinary suggestion and ownership verification routes are free. Paid promotion is separate.",
    linkType: "dofollow",
    linkEvidence: "example",
    linkNote:
      "The main website button on the example page is a direct followed link. Other links on that page, including pricing, can be nofollow.",
    linkSourceUrl: "https://www.saashub.com/notion-alternatives",
    reciprocal: "none",
    requirements: [
      "Public product URL on a dedicated domain",
      "Concise description and competing products",
      "Email on the product domain if you want to verify ownership",
    ],
    steps: [
      "Search for the product. If you find it, claim the existing page.",
      "Enter the product URL and describe its function for someone comparing alternatives.",
      "After approval, verify the profile and keep the category and pricing up to date.",
    ],
    review:
      "SaaSHub reviews submissions and gives verified products higher priority. It does not give a fixed publication date.",
    rating: 82,
  },
  {
    slug: "shipyard-hq",
    name: "Shipyard HQ",
    domain: "shipyardhq.dev",
    logo: "directories/logos/834dee6045d85addd61932d1fa4566b145d44e9e36c2b9b891205240c5172d33.webp",
    category: "launches",
    productTypes: [
      "saas",
      "browser_extension",
      "mobile_app",
      "desktop_app",
      "api",
      "open_source",
      "other",
    ],
    summary: "Publish a free product page and track visits and website clicks.",
    headline: "How to submit to Shipyard HQ",
    searchDescription:
      "Publish a free Shipyard HQ product page, choose the right category and pricing, then check whether visitors reach your website after launch.",
    article: `## Build the listing around the first useful task

A founder browsing Shipyard can discover a product through its category, platform or pricing model. Start with the combination someone would actually look for. A web app that converts a bank export into an invoice report could belong under finance. Leading with the underlying document parser would attract a different reader.

> Example pitch. “Turn a bank CSV into a list of invoices that still need a payment match. Try the included sample before connecting your own accounts.”

Show the resulting list in the first screenshot. If exporting it requires a subscription, explain that distinction in the pricing copy. Visitors should know which part of the example they can finish for free.

## Use the free page to decide what to change

After publication, open the public page from Browse. Check the cropped logo, read the short pitch at phone width and follow the website button. In product analytics, look at visits to the listing and clicks to your site over the same dates.

If people read the page and rarely click, try a clearer screenshot or a more specific promise. If they click but leave before trying the sample, inspect the landing page. The second problem calls for a different fix. Use the result to decide whether extra visibility would help.`,
    eligibility:
      "Shipyard HQ is our own launch platform. It suits new releases and existing products that people can discover by category, platform or pricing. Describe what someone can try today and mark an unreleased product as pre-launch.",
    submissionUrl: "https://shipyardhq.dev/member/products/add",
    instructionsOnly: false,
    sourceUrl: "https://shipyardhq.dev/pricing",
    method: "account",
    pricing: "freemium",
    priceNote:
      "A free listing includes a public product page, a standard launch card and directory placement. Featured and Pro offer paid visibility. A Shipyard badge on your site is optional.",
    linkType: "dofollow",
    linkEvidence: "free_plan",
    linkNote:
      "Free product pages link directly to the maker’s website with an ordinary followed link. Shipyard marks paid website links as sponsored and tracks website clicks.",
    linkSourceUrl: "https://shipyardhq.dev/editorial-policy",
    reciprocal: "optional",
    requirements: [
      "Shipyard account and permission to list the product",
      "Product website, name, short pitch and description",
      "Logo and screenshots showing the product in use",
      "Category, product type, supported platforms and pricing",
    ],
    steps: [
      "Sign in and open Submit a product. Enter the public website for your app.",
      "Check the listing details, select the relevant categories and add an image that shows the main task.",
      "Review the listing and choose the free launch option if you want standard placement.",
      "After publication, check the public page and use product analytics to compare visits with website clicks.",
    ],
    review:
      "A published listing can appear in Browse and relevant categories. The editorial team may correct or remove misleading or copied content. Publication does not guarantee a leaderboard position or an editorial pick.",
    rating: 37,
  },
  {
    slug: "smol-launch",
    name: "Smol Launch",
    domain: "smollaunch.com",
    logo: "directories/logos/285dc1e44d4d4a471d8f1ae3218ee29a4ddd3162b23c7a1fdf07c6179eb9ca84.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app"],
    summary: "Join a weekly board after voting on other makers’ launches.",
    headline: "Smol Launch’s weekly vote and verification checklist",
    searchDescription:
      "Time your Smol Launch submission around the weekly voting window, choose between Free and Free Verified and tell a verification badge from a winner badge.",
    article: `## The week you participate and the week you launch

The free submission step refers to five other launches in the current week. Set time aside to try them before you complete the form. If you start a draft near the weekly reset, check the participation indicator again when you return. A saved product description alone does not establish that the current requirement is complete.

Smol Launch lists Monday at 9 a.m. Pacific time as the start of a launch. Put that event on a calendar using the Pacific time zone so a seasonal clock change does not move your support shift by an hour.

## Two badges that mean different things

Free Verified asks for a Smol Launch badge on your homepage as part of the entry process. The winner badges come after the competition. Keep the artwork and claims separate when preparing your announcement.

For the first day, share what a visitor can try and ask for feedback on one task. Once the week closes, use the final result to decide whether to add an award to that announcement. A product can be verified without finishing on the podium.`,
    eligibility:
      "An option for indie makers willing to try and vote on other products before their launch week. The verified route adds a homepage badge.",
    submissionUrl: "https://smollaunch.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://smollaunch.com/how-it-works",
    method: "account",
    pricing: "freemium",
    priceNote:
      "Free entries require votes on five other launches that week. Paid entries skip the community steps.",
    linkType: "dofollow",
    linkEvidence: "example",
    linkNote:
      "The example listing’s website button goes directly to the product without nofollow or sponsored. The badge is a separate verification option.",
    linkSourceUrl: "https://smollaunch.com/products/knowmad",
    reciprocal: "optional",
    requirements: [
      "Maker account and public product URL",
      "Five votes on other products for the free route",
      "Homepage access if you choose Free Verified",
    ],
    steps: [
      "Paste the product URL and review the imported details.",
      "Choose a launch week and the plan you can meet. For a free launch, complete the required votes.",
      "Check the review result before promoting your weekly page.",
    ],
    review:
      "Smol Launch reviews submissions before the selected week starts. Final standings determine the award badges.",
    rating: 77,
  },
  {
    slug: "sourceforge",
    name: "SourceForge",
    domain: "sourceforge.net",
    logo: "directories/logos/fd17ef6e788a28bd7b70152a2f51260e7e5f66cb4054eadceb2350ffe6daa599.webp",
    category: "software",
    productTypes: ["saas", "desktop_app", "mobile_app", "api"],
    summary:
      "Create a business software profile for buyers researching vendors.",
    headline: "Which SourceForge submission fits your software?",
    searchDescription:
      "Choose between a business software listing and an open-source project, then prepare the deployment, support and pricing details a buyer will look for.",
    article: `## A hosted service and its source code have different audiences

Consider a company that maintains an open-source inventory tracker and sells a hosted edition. A hospital evaluating the hosted service wants to know who handles upgrades, where to ask for support and how many locations the subscription covers. A developer looking for the code needs a license, a repository and a reproducible release.

The business software request linked here is the route for the purchasing decision. Use the project-hosting workflow separately if you intend to distribute and maintain code through SourceForge. A link to a repository alone leaves the commercial terms unresolved.

## Give the buyer a boundary they can verify

> Example vendor description. “Warehouse teams can scan incoming stock from a mobile browser. The hosted plan includes nightly backups for two locations. Companies running the community edition maintain their own database.”

Have the person responsible for support check each commitment. Review the contact destination on the existing vendor profile before launching a new campaign. If a previous reseller or domain is still listed, resolve ownership first so that a real enquiry reaches the right team.`,
    eligibility:
      "Use the business software form for a product sold to companies. SourceForge has a different workflow for hosting an open-source code project.",
    submissionUrl: "https://sourceforge.net/software/vendors/new",
    instructionsOnly: false,
    sourceUrl: "https://sourceforge.net/software/vendors/pricing/",
    method: "form",
    pricing: "freemium",
    priceNote:
      "A basic business listing is free. Paid vendor packages add promotional tools and more profile options.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The pricing page explains placement benefits but does not establish a consistent link attribute for the basic listing.",
    linkSourceUrl: null,
    reciprocal: "none",
    requirements: [
      "Company name, website, location and contact details",
      "High-resolution square logo in PNG, JPG or GIF",
      "English product description and intended buyers",
    ],
    steps: [
      "Search the catalog first. Claim an existing page instead of requesting a duplicate.",
      "Provide company details and explain the business problem your software addresses.",
      "Upload the logo and submit the business listing request. Review optional marketing plans separately.",
    ],
    review:
      "The form is a request for a vendor listing. No fixed review deadline is stated for the basic option.",
    rating: 93,
  },
  {
    slug: "startup-stash",
    name: "Startup Stash",
    domain: "startupstash.com",
    logo: "directories/logos/61e1e082dd38973a6a8820dd02d9181aac8ad0a0ab265c2cc5aa8d3247b0d8bf.webp",
    category: "software",
    productTypes: ["saas", "api", "desktop_app", "browser_extension"],
    summary: "Put a tool in front of founders choosing their software stack.",
    headline: "Review a Startup Stash draft before applying",
    searchDescription:
      "Check a generated Startup Stash profile for the right audience, category and plan details. Find the free application after the preview and compare paid options.",
    article: `## Audit the draft against a real startup purchase

A homepage often describes the broadest version of a product. A founder browsing a directory is usually trying to finish one job. Take a payroll platform that also handles contractor invoices. A draft built from the homepage could suggest that every customer can run payroll in every market where contractors can submit invoices.

Check the profile for the country, team size, billing unit and feature that matter to the first buyer. If the free plan covers only invoice collection, make that distinction visible before the reader leaves the directory.

## What would put you on a shortlist?

Open two tools from the category you are considering. Write down the question a founder might ask to choose between them. Use the answer to pick a screenshot and tighten the first sentence.

> Example buyer question. “Can a team collect a contractor’s first invoice without setting up monthly payroll?”

Save the preview once those details are correct, then finish the application. A generated page is still a draft. Keep the confirmation separate from the preview URL so you can tell which step you completed.`,
    eligibility:
      "Best for a product that fits a specific startup task such as hiring, billing or customer support. Include enough detail for editors to compare it with alternatives.",
    submissionUrl: "https://startupstash.com/get-listed/",
    instructionsOnly: false,
    sourceUrl: "https://startupstash.com/get-listed/",
    method: "form",
    pricing: "freemium",
    priceNote:
      "A free application is available after the preview. Paid packages prioritize review and add profile features.",
    linkType: "dofollow",
    linkEvidence: "example",
    linkNote:
      "The example tool’s website link is direct and uses noopener and external. Other profiles may use redirects, and free applications do not guarantee this link format.",
    linkSourceUrl: "https://startupstash.com/tools/figma/",
    reciprocal: "unknown",
    requirements: [
      "Public URL with a clear offer",
      "Feature, pricing and platform details",
      "A specific startup use case and competing tools",
    ],
    steps: [
      "Enter the URL to preview how the site describes your product.",
      "Check the facts and choose a category based on the buyer’s task.",
      "Choose the free application below the paid packages to enter editorial review.",
    ],
    review:
      "A saved preview is a draft. Editors check the product and its fit before publishing. The free queue can take several weeks.",
    rating: 67,
  },
  {
    slug: "startupbase",
    name: "StartupBase",
    domain: "startupbase.io",
    logo: "directories/logos/edf2b6dce2230980d5beeec8b590a99e9abd89040f72ed9bef7906ac0f3b218c.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app"],
    summary: "Enter a daily product launch queue with an optional badge.",
    headline: "Plan a StartupBase launch with one day’s notice",
    searchDescription:
      "Prepare a flexible launch for the StartupBase queue, decide whether to add a badge and understand how the daily results affect a free listing.",
    article: `## Make a launch kit someone else can use

The free route can give you little notice. Put the product URL, logo, one screenshot and a short description in a shared folder. Include the email address that receives the scheduling message and the name of the person who can fix a broken signup flow. Let a teammate check that the instructions work without your help.

For a browser extension, keep a second link to the live store page. A review delay in the store can make a perfectly good launch page useless on the day visitors arrive. Wait until the version you describe is available to the public.

## Decide what you can move

A badge may change your place in the queue. Moving forward helps only if the product, support coverage and onboarding email are ready sooner too. When a customer announcement must coincide with a particular date, compare that date with the options shown in the scheduling screen.

After the launch, record the final ranking, the website destination and the first actions visitors completed. Those are three different observations. Use the first two to check how StartupBase presented the product and the third to decide whether the audience was useful.`,
    eligibility:
      "A fit for founders with a working product and a flexible schedule. Prepare to share your launch at short notice if you take the free route.",
    submissionUrl: "https://startupbase.io/submit",
    instructionsOnly: false,
    sourceUrl: "https://startupbase.io/launch",
    method: "account",
    pricing: "freemium",
    priceNote:
      "Free launches wait for an opening. Paid options offer earlier dates or date selection.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "The daily top three earn a followed link on the free route. Paid launches include a followed link. A badge can move a free product up the queue.",
    linkSourceUrl: "https://startupbase.io/launch",
    reciprocal: "optional",
    requirements: [
      "Product URL and maker account",
      "Screenshots and a short explanation",
      "Monitored email for launch notifications",
    ],
    steps: [
      "Check whether you need a first launch or a relaunch.",
      "Add the product and choose the queue or a paid date. Review how the optional badge affects your place.",
      "Check your notification email and get the launch materials ready.",
    ],
    review:
      "A person reviews the submission. StartupBase says free launches receive an email the day before publication.",
    rating: 77,
  },
  {
    slug: "tinylaunch",
    name: "TinyLaunch",
    domain: "www.tinylaunch.com",
    logo: "directories/logos/c81b5f5f117ef01db5231bac9d5704dbc8052a754ddb125444b15ba456fcf046.webp",
    category: "launches",
    productTypes: ["saas", "mobile_app", "desktop_app"],
    summary: "Enter a launch queue for a chance at a top-three badge.",
    headline: "What a free TinyLaunch listing includes",
    searchDescription:
      "Compare a queue slot with a scheduled TinyLaunch placement, plan a clear homepage preview and check what the top-three backlink claim covers.",
    article: `## Design for the moment before someone opens the page

A visitor scrolling a launch board sees many small product images. Shrink your first screenshot until it is about the width of a phone. Is the key result still readable? A timeline with a dozen tracks might be convincing inside a product tour but difficult to interpret at that size.

For a podcast editor, try a cropped waveform with one long pause selected and the shorter result immediately below. Keep the full editor view for visitors who open the listing. A useful headline tells them why those two waveforms differ.

> Example. “Remove long silences from interviews while keeping natural pauses.”

## What does the word backlink tell you?

TinyLaunch’s pricing page connects the advertised backlink on the free plan to a top-three finish. The word alone leaves the actual link attributes open. After launch, check whether a visitor can still reach the product page, where its website button leads and whether referral visits appear in your analytics. Use the scheduling option when controlling the date has a clear benefit for your release.`,
    eligibility:
      "For makers who want a product page and a period of homepage visibility. Check available dates if the launch must line up with a release.",
    submissionUrl: "https://www.tinylaunch.com/dashboard/products/new",
    instructionsOnly: false,
    sourceUrl: "https://www.tinylaunch.com/pricing",
    method: "account",
    pricing: "freemium",
    priceNote:
      "The standard queue is free. Paid placement skips the queue and lets you schedule.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "The free plan reserves its advertised backlink for the top three. Paid placement includes a backlink. The pricing page does not specify the exact HTML attribute.",
    linkSourceUrl: "https://www.tinylaunch.com/pricing",
    reciprocal: "unknown",
    requirements: [
      "TinyLaunch account",
      "Working URL and launch description",
      "Logo and product screenshots",
    ],
    steps: [
      "Open a new product in the dashboard and sign in.",
      "Prepare a clear first screenshot and check the listing preview.",
      "Use the standard queue or select a paid date if timing matters.",
    ],
    review:
      "Free launches follow the standard queue. Check the dashboard for the confirmed date and the board for the final ranking.",
    rating: 75,
  },
  {
    slug: "toolfound",
    name: "Toolfound",
    domain: "toolfound.com",
    logo: "directories/logos/563fe3c55cc545fa9327ce11bb90f69fa4604abe74f9acb5ba882d4e3ca3bec1.webp",
    category: "launches",
    productTypes: ["saas", "api", "browser_extension"],
    summary: "Turn a public product URL into a scheduled directory listing.",
    headline: "Verify your domain and check a Toolfound draft",
    searchDescription:
      "Find the free launch date, choose a domain verification method and fix outdated content that Toolfound imported from your product website.",
    article: `## Which proof of ownership can you supply?

Start with the email address you want associated with the listing. Toolfound describes verification through an address on the product domain. If you use a personal inbox, its form also offers a site meta tag or a DNS TXT record.

A maker who controls the marketing site but has no access to DNS can ask the person responsible for the page template to add the supplied tag. If the website is managed by a separate agency, find out who can make that change before relying on the proposed date. Use the verification value shown in your own account.

## Check the draft against the current product

Imagine you recently changed the name of a browser extension. The main heading is current, but the social preview image and page description still use the previous name. Compare the generated listing, browser tab and shared preview. Correct the public metadata as well as the draft so the old branding does not reappear the next time someone shares the link.

Toolfound displays the assigned free date before verification. Record it, complete the ownership step and then check the status in the account you plan to keep.`,
    eligibility:
      "Best for a maker who can verify the product domain. The listing draft is based on the public page, so check it for stale screenshots or old pricing.",
    submissionUrl: "https://toolfound.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://toolfound.com/submit",
    method: "form",
    pricing: "freemium",
    priceNote:
      "The free queue assigns a date. Priority lets you choose an earlier slot and Plus adds recurring benefits.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "Toolfound describes verified free listings as followed, paid placements as sponsored and its own domains as nofollow.",
    linkSourceUrl: "https://toolfound.com/submit",
    reciprocal: "none",
    requirements: [
      "Public product page",
      "Access to verify the domain",
      "Current copy and graphics on the landing page",
    ],
    steps: [
      "Paste the product link to create a draft.",
      "Correct the imported information and check the proposed free date before choosing an upgrade.",
      "Verify the domain so the listing can go live on its assigned day.",
    ],
    review:
      "The assigned date depends on queue length. A generated draft is not a published listing.",
    rating: 29,
  },
  {
    slug: "toolify",
    name: "Toolify",
    domain: "www.toolify.ai",
    logo: "directories/logos/c3a285e79f1b94fcf36df79d5209ee1866c7709c9fa4a68505dbabbf6a6c45e1.webp",
    category: "ai_tools",
    productTypes: ["saas", "mobile_app", "api", "browser_extension"],
    summary: "Publish a paid AI tool listing with translated descriptions.",
    headline: "What to check before paying for a Toolify listing",
    searchDescription:
      "Prepare English product copy that survives translation, review the paid package and test the links on each language version of your Toolify page.",
    article: `## A small glossary can prevent an expensive rewrite

Translation gets difficult when the same word describes two different things. For an AI video tool, a “credit” might buy a second of video, a minute of processing or a single export. Spell out the unit in English and keep the product name, plan names and technical terms consistent across the submission and landing page.

> Example for a captioning tool. “Transcribe up to 30 minutes of audio per month on the free plan. Download a subtitle file in SRT format. Additional transcription time is sold in one-hour packs.”

If the interface only works in English, say that explicitly. A translated listing can attract a reader who expects localized controls and support too.

## Test the purchase as a distribution expense

Choose one market where your team can support new customers and record the number of completed trial exports before the listing goes live. After publication, check the translated plan limits with a fluent reader, follow the website link on mobile and compare trial exports from referred visitors. The publisher’s description of a link cannot tell you what those visitors will do. To test the product pitch without an upfront listing fee, see [Future Tools](/directories/future-tools).`,
    eligibility:
      "For a working AI product with a public page and a budget for distribution. Have someone review technical terminology before relying on automated translations.",
    submissionUrl: "https://www.toolify.ai/submit",
    instructionsOnly: false,
    sourceUrl: "https://www.toolify.ai/submit",
    method: "form",
    pricing: "paid",
    priceNote:
      "The submission page lists a $99 package. Check the total before paying.",
    linkType: "dofollow",
    linkEvidence: "policy",
    linkNote:
      "Toolify advertises followed links in this package. This is the publisher’s description of a paid placement, with no guarantee of a search benefit.",
    linkSourceUrl: "https://www.toolify.ai/submit",
    reciprocal: "unknown",
    requirements: [
      "Tool name and product URL",
      "English description or a landing page suitable for generating one",
      "Budget approval for the paid listing",
    ],
    steps: [
      "Enter the tool name and website.",
      "Choose generated copy or supply your own English text for translation.",
      "Check the displayed package, total and publication terms before paying.",
    ],
    review:
      "Toolify advertises publication within 48 hours. Check the finished listing for translation errors and test its destination URL.",
    rating: 73,
  },
  {
    slug: "toolpilot",
    name: "ToolPilot",
    domain: "www.toolpilot.ai",
    logo: "directories/logos/8677ab2506c20e90cf9e6f60c699fd552ecd9b5d59b4071877c36e58c6a40183.webp",
    category: "ai_tools",
    productTypes: ["saas", "mobile_app", "desktop_app", "api"],
    summary: "Submit an AI tool after linking back to ToolPilot.",
    headline: "Check ToolPilot’s link-back rule before submitting",
    searchDescription:
      "Find out whether your product website can host the ToolPilot badge, what address to provide as evidence and how to check the link after a redesign.",
    article: `## Can a reviewer reach the link without an account?

An AI keyboard may have a public store listing and a support site hosted by the developer. Only one of those pages is likely to be editable by the team. Check the current placement instructions to see whether the page you control is suitable. If the only editable surface is inside the keyboard’s settings screen, contact ToolPilot before spending time on the form.

Choose a supplied graphic that remains legible on the actual page background. Test the destination with a keyboard as well as a pointer. A linked image should tell a screen reader where it goes, so make sure its accessible name identifies ToolPilot.

## Keep the page address with the submission

The address a reviewer needs is the public page where the badge appears. Save it alongside the submission email and the placement instructions. When you move the website or replace a footer component, revisit that address and confirm the link still works.

If a link back conflicts with your site policy, compare [Future Tools](/directories/future-tools) before committing to a placement you will have to remove.`,
    eligibility:
      "Choose this route only if you can add a linked badge or logo to the product website. An app store page alone will not meet that requirement.",
    submissionUrl: "https://www.toolpilot.ai/pages/submit-your-ai-tool",
    instructionsOnly: false,
    sourceUrl: "https://www.toolpilot.ai/pages/submit-your-ai-tool",
    method: "form",
    pricing: "free",
    priceNote:
      "A free listing requires a link back to ToolPilot. Confirm that you can keep it on your site.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The form explains the backlink you must provide. It does not establish which link attribute your listing will receive.",
    linkSourceUrl: null,
    reciprocal: "required",
    requirements: [
      "Product website and a concise description",
      "Access to publish a linked badge or logo",
      "URL of the page displaying the badge",
    ],
    steps: [
      "Pick one of the approved badges or logos on the submission page.",
      "Publish it on the product website and check the link as a visitor.",
      "Fill out the submission and provide the badge URL or confirm placement by email as instructed.",
    ],
    review:
      "ToolPilot checks the reciprocal link as part of free listing eligibility. The submission form does not give a fixed deadline.",
    rating: 80,
  },
  {
    slug: "topai-tools",
    name: "TopAI.tools",
    domain: "topai.tools",
    logo: "directories/logos/9af8f2fd64f8805cc8195024b7e7a71ee3db8148d55abf857824915918235784.webp",
    category: "ai_tools",
    productTypes: ["saas", "api", "mobile_app", "browser_extension"],
    summary: "Buy a fast-track AI listing with optional homepage promotion.",
    headline: "Claim a TopAI.tools profile or buy a new listing?",
    searchDescription:
      "Check for a profile under an older name, compare Fast Track with a featured week and decide which page changes to prepare before paying.",
    article: `## Search for the tool the way an existing user would

Try the domain, the previous product name and the name of its most prominent feature. An AI headshot service may have started as a feature of a photo editor. If an old result points to the current product, check the ownership and editing options before buying a second listing.

Record the URL, owner contact and facts that need to change. A pricing correction on a live page is a different request from launching a new service. Ask the publisher to resolve an ownership conflict before checking out with an unrelated account.

## How much of the featured week could you use?

A featured period is short enough that landing page work can consume a meaningful share of it. Finishing the demonstration two days into a seven-day promotion leaves five days with a working demo. Get the sample image, consent explanation and export flow ready in advance.

For a basic listing, prioritize accuracy over timing. Test the destination after publication, check the visible plan limits and confirm that the account responsible for later updates can edit the page.`,
    eligibility:
      "For an AI product with a budget for a paid directory. Check the existing catalog before purchasing, particularly if the tool may already have a page.",
    submissionUrl: "https://topai.tools/submit",
    instructionsOnly: false,
    sourceUrl: "https://topai.tools/submit",
    method: "form",
    pricing: "paid",
    priceNote:
      "Fast Track is listed at $47 once. The more expensive featured package includes seven days of promotion.",
    linkType: "unknown",
    linkEvidence: "unknown",
    linkNote:
      "The advertised package describes placement and editing rights. No consistent outgoing link attribute was confirmed.",
    linkSourceUrl: null,
    reciprocal: "unknown",
    requirements: [
      "Live AI tool and URL",
      "Description, screenshots and features",
      "Budget for a one-time listing fee",
    ],
    steps: [
      "Search for an existing tool page first.",
      "Compare Fast Track with the featured package and read the edit policy.",
      "Confirm the package at checkout, then follow the instructions for claiming and editing the listing.",
    ],
    review:
      "The Fast Track offer advertises publication within 48 hours. Paid listings can be edited from the owner’s account.",
    rating: 66,
  },
  {
    slug: "turbo0",
    name: "Turbo0",
    domain: "turbo0.com",
    logo: "directories/logos/75969d2a9f1f65b40b2b7faa75a27d7d0331e52a9fe9287e442f3aa097ac498d.webp",
    category: "software",
    productTypes: ["saas", "browser_extension", "desktop_app"],
    summary:
      "List a creator tool if your site meets the free plan’s DR threshold.",
    headline: "Does your creator tool qualify for Turbo0’s free plan?",
    searchDescription:
      "Turbo0 checks the submitting domain’s rating and asks for a link back. Review both conditions and prepare an example that shows the creator workflow.",
    article: `## Which domain needs to pass the rating check?

The score in Shipyard’s comparison table belongs to Turbo0. The free submission rule applies to the website you plan to list. Turbo0 describes the cutoff as **above 10**, so a rating of exactly 10 falls short of the wording on the pricing page. Check the current value for the actual product domain before you prepare a badge.

A team launching a new product on its own domain should avoid assuming that a separate company website’s rating applies. If the tool has moved between domains, ask which address the publisher will evaluate and keep the public destination consistent.

## Show one step in a creator’s process

A video editor might let someone resize a recording, generate captions and schedule a post. Pick the task that would make a creator open the tool in the middle of a project.

> Example. “Turn a landscape interview into a vertical clip. Preview the speaker crop, adjust caption placement and export a file for a short-form video.”

Pair the finished clip with the original frame. If the site cannot meet both free conditions, compare the regular queue on [Product Watch](/directories/product-watch) before committing a promotion budget.`,
    eligibility:
      "Best for online tools used by content creators. The free plan requires your own domain to have an Ahrefs DR above 10 and to link back to Turbo0.",
    submissionUrl: "https://turbo0.com/submit",
    instructionsOnly: false,
    sourceUrl: "https://turbo0.com/pricing",
    method: "account",
    pricing: "freemium",
    priceNote:
      "Free review is available to qualifying domains. Paid plans make the reciprocal link optional and offer faster publication.",
    linkType: "dofollow",
    linkEvidence: "free_plan",
    linkNote:
      "The publisher advertises followed links on the free plan. The DR threshold applies to your website, separately from Turbo0’s own rating.",
    linkSourceUrl: "https://turbo0.com/pricing",
    reciprocal: "required",
    requirements: [
      "Account and public tool website",
      "Own domain with DR above 10 for free review",
      "Permission to add a link back to Turbo0",
    ],
    steps: [
      "Check your site’s eligibility against the live pricing page.",
      "Sign in, select a category and explain the creator workflow your tool supports.",
      "Complete the reciprocal link requirement for the free plan or check the paid terms first.",
    ],
    review:
      "Turbo0 estimates two weeks for the free review. Check the published profile to confirm the links and description.",
    rating: 82,
  },
  {
    slug: "uneed",
    name: "Uneed",
    domain: "www.uneed.best",
    logo: "directories/logos/4581ac09fff2c4db695a345371d1c84ad06497c1a14c8adba44fdca0bbee3563.webp",
    category: "launches",
    productTypes: ["saas", "desktop_app", "mobile_app", "browser_extension"],
    summary: "Choose a free launch queue or pay for an earlier date.",
    headline: "Uneed’s free launch queue and listing retention rules",
    searchDescription:
      "Understand what an Uneed score of 10 or 20 changes, what happens below the threshold and which launch options let you choose a date.",
    article: `## Can you afford to use the free launch now?

Uneed gives a product one turn in its free queue. Think about which version you want someone to encounter on launch day. If your current page is a waitlist and a working trial will be available before your assigned slot, plan the handoff now. Check the live preview again once the trial replaces the waitlist.

The score affects two outcomes. With a free launch, a score of 9 returns the product to the dashboard. At 15 the page remains available with a nofollow link. At 20 the published terms provide a followed link. These examples refer to the **upvote score** that Uneed displays.

## If you miss the threshold

Check your dashboard before sharing the listing as a permanent reference. Uneed describes a paid relaunch as the next option for a product that fell out of the free queue. Decide whether its first audience gave you useful feedback before spending more.

For a developer utility that needs a stable place to send users while you wait, [DevHunt](/directories/devhunt) separates the permanent tool page from the launch event.`,
    eligibility:
      "Useful for digital products with a public landing page and users who can give launch-day feedback. Check the current queue before planning a time-sensitive announcement.",
    submissionUrl: "https://www.uneed.best/submit-a-tool",
    instructionsOnly: false,
    sourceUrl: "https://www.uneed.best/is-uneed-worth-it",
    method: "account",
    pricing: "freemium",
    priceNote:
      "The waiting line is free. Fast-track and date selection are paid options. The live queue changes as slots fill.",
    linkType: "conditional",
    linkEvidence: "policy",
    linkNote:
      "On the free route, an upvote score of 10 keeps the page online and 20 earns a followed link. Scores of 10–19 get nofollow. Paid options have different thresholds.",
    linkSourceUrl: "https://www.uneed.best/is-uneed-worth-it",
    reciprocal: "unknown",
    requirements: [
      "Product name and website address",
      "Account to save the listing",
      "Logo, screenshots and copy to correct the imported preview",
    ],
    steps: [
      "Enter your name and URL to generate a preview.",
      "Review the imported details and correct the images, category and description before saving.",
      "Compare the assigned free date and the retention rules with the paid options.",
    ],
    review:
      "The free schedule depends on the queue. Check the launch result afterwards because a free listing can be removed if it misses the score threshold.",
    rating: 77,
  },
  {
    slug: "wordpress-org",
    name: "WordPress.org",
    domain: "wordpress.org",
    logo: "directories/logos/14adfe0486e808eb3412d83d77eb4a470e7169f91ee4b5d7576f9ffded2d1826.webp",
    category: "marketplaces",
    productTypes: ["open_source", "other"],
    summary: "Distribute a plugin through the WordPress plugin directory.",
    headline: "Prepare a WordPress.org plugin ZIP for review",
    searchDescription:
      "Check how WordPress.org derives a plugin slug, test the ZIP on a clean installation and prepare for the handoff from review to release.",
    article: `## The name inside the ZIP matters

WordPress.org uses the Plugin Name header in the main plugin file when forming the directory URL. Check that header against the public name and the name in your readme. A development codename left in the header can become the basis for a URL you plan to share for years. Review the proposed slug while the submission is still being reviewed.

A plugin that connects to another service should describe the integration clearly. Avoid a name that could lead a site owner to assume the service operates or endorses your plugin.

## Run the test a reviewer can repeat

Install the exact archive you intend to upload on a fresh WordPress site. A test from a working checkout can hide missing compiled assets. For a form extension, create a page with the form, submit a sample entry as a visitor and confirm that the result appears where the readme says it will.

Deactivate the plugin and revisit the page. Document any configuration that must survive reactivation. If review succeeds, follow the repository instructions in the approval message and verify the version a visitor can actually download before announcing it.`,
    eligibility:
      "For a working WordPress plugin with GPL-compatible code and assets. A WordPress theme or an unrelated SaaS landing page belongs elsewhere.",
    submissionUrl: "https://wordpress.org/plugins/developers/add/",
    instructionsOnly: false,
    sourceUrl: "https://wordpress.org/plugins/developers/add/",
    method: "account",
    pricing: "free",
    priceNote:
      "WordPress.org provides free hosting and review for qualifying plugins.",
    linkType: "nofollow",
    linkEvidence: "example",
    linkNote:
      "The example plugin’s description uses nofollow and ugc on external links. Support and author links can have different attributes.",
    linkSourceUrl: "https://wordpress.org/plugins/contact-form-7/",
    reciprocal: "none",
    requirements: [
      "WordPress.org account with a monitored inbox",
      "Installable plugin ZIP with license information",
      "Readme with setup steps and any external service disclosures",
    ],
    steps: [
      "Check naming, licensing and the plugin guidelines, then test a clean installation.",
      "Sign in and upload the complete plugin ZIP for review.",
      "Respond to reviewer requests. Follow the repository instructions after approval to publish the release.",
    ],
    review:
      "The review page estimates 1–10 days and does not offer expedited review. Complex plugins may take longer.",
    rating: 97,
  },
]

export function submissionDirectorySeed(publishedAt = new Date()) {
  const guides: SubmissionDirectory[] = []
  const ratings: SubmissionDirectoryRating[] = []
  for (const { rating, ...entry } of catalog) {
    guides.push({
      ...entry,
      status: "published",
      cover: null,
      verifiedAt,
      publishedAt,
      createdAt: publishedAt,
      updatedAt: publishedAt,
    })
    ratings.push({
      directorySlug: entry.slug,
      measuredOn,
      rating,
      version: "dr3",
    })
  }
  return { guides, ratings }
}

// Insert a rating only for the guide created in this transaction. Existing
// slugs, hosts (including www aliases), drafts, edits and history stay intact.
export async function seedSubmissionDirectories(prisma: PrismaClient) {
  const { guides, ratings } = submissionDirectorySeed()
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SET LOCAL TIME ZONE 'UTC'`
    const inserted = await tx.submissionDirectory.createManyAndReturn({
      data: guides,
      skipDuplicates: true,
      select: { slug: true },
    })
    if (!inserted.length) return 0
    const created = new Set(inserted.map((row) => row.slug))
    await tx.submissionDirectoryRating.createMany({
      data: ratings.filter((row) => created.has(row.directorySlug)),
    })
    return inserted.length
  })
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  import("@/lib/prisma")
    .then(async ({ default: prisma }) => {
      try {
        const count = await seedSubmissionDirectories(prisma)
        console.info(
          "Added",
          count,
          "submission directories. Existing entries preserved.",
        )
      } finally {
        await prisma.$disconnect()
      }
    })
    .catch(() => {
      console.error(
        "Directory seed failed. Check the database connection and run prisma:deploy first.",
      )
      process.exitCode = 1
    })
}
