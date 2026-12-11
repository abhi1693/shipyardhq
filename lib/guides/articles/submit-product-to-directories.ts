import type { GuideContent } from "../types"

export default {
  slug: "submit-product-to-directories",
  eyebrow: "Product directories",
  title: "How to Submit Your Product to Directories",
  metaDescription:
    "Submit your app, SaaS, or startup to product directories with this practical checklist for better listings, referral traffic, and launch discovery.",
  lede: "One directory sends forty visitors. Another sends eight. Two people from each come back to use your product. Which listing deserves another week of your launch budget?",
  example: {
    title: "A listing for a vocabulary extension",
    rows: [
      {
        label: "Who it helps",
        text: "Language learners reading articles in a supported browser.",
      },
      {
        label: "What they do",
        text: "Highlight a word and save its sentence to a flashcard deck.",
      },
      {
        label: "What they can check",
        text: "Open a sample card and see which browsers support installation.",
      },
    ],
  },
  directAnswer:
    "Write the three lines a buyer needs before collecting a list of places to submit them. Take a screenshot that proves the middle line.",
  cover: "/guides/submit-product-to-directories.webp",
  updatedAt: "2026-12-11",
  factCheckedAt: "2026-12-11",
  sources: [
    {
      title: "Google: Qualify outbound links",
      url: "https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links",
      supports:
        "How ordinary, sponsored, and user-generated links should be identified.",
    },
    {
      title: "Google Analytics: Campaign URL parameters",
      url: "https://support.google.com/analytics/answer/10917952",
      supports:
        "Use source, medium, and campaign labels to measure directory referrals.",
    },
  ],
  sections: [
    {
      id: "prepare",
      navTitle: "Submission pack",
      title: "Make a submission pack",
      summary:
        "Save the canonical URL, a square logo, a real screenshot, pricing, supported platforms, and a one-sentence description in one document. Check those facts again before a paid placement goes live.",
      paragraphs: [
        "Your short description should say what the product is, who it helps, and the main outcome in one or two sentences. Your longer description can explain the problem, key features, ideal use cases, pricing model, supported platforms, and what makes the product different. Write for a person comparing options, not for a search engine counting repeated keywords.",
      ],
      bullets: [
        "Product name, website URL, launch date, and founder or team name",
        "A specific tagline that identifies the category and audience",
        "A useful 150–400 word description written in complete sentences",
        "Square logo, clear screenshots, and descriptive image text",
        "Category, product type, pricing model, platforms, and use cases",
        "A tracked link or analytics note so you can measure each directory",
        "Example: use /?utm_source=shipyard&utm_medium=directory&utm_campaign=launch in your own campaign reporting. Keep names and email addresses out of campaign labels.",
      ],
    },
    {
      id: "choose",
      navTitle: "Choosing directories",
      title: "Find the shelf a buyer visits",
      summary:
        "Browse the category yourself. Can a language teacher narrow the results by device or lesson type? Read three neighboring listings. If you can’t picture the buyer choosing between them, spend your time elsewhere.",
      paragraphs: [
        "Use broad launch communities for an initial wave of attention, category directories for long-term discovery, local or industry directories for a precise audience, and software comparison sites when buyers are already evaluating alternatives. Shipyard combines a permanent product page with category, use-case, platform, pricing, and leaderboard discovery paths, so one complete listing can appear in several relevant contexts.",
      ],
      bullets: [
        "Broad launch platform: useful for launch-day feedback and community reach",
        "Curated product directory: useful for ongoing browsing and search discovery",
        "Niche directory: useful for high-intent visitors in one market or workflow",
        "Comparison site: useful when buyers search for alternatives and pricing",
        "Founder community: useful for feedback, relationships, and early advocates",
      ],
    },
    {
      id: "listing",
      navTitle: "Writing the listing",
      title: "Show one complete use",
      summary:
        "Let a student see a word in its original sentence and the resulting flashcard. Explain whether they need an account to review the deck. A finished action gives the reader more to judge than a row of feature badges.",
      paragraphs: [
        "Add screenshots that show the actual product, not only decorative graphics. Pick the narrowest accurate categories, and use a handful of meaningful tags rather than every popular term. If a directory lets you update the listing, return after launch to add new pricing, integrations, screenshots, and proof from real customers.",
      ],
      bullets: [
        "Lead with the product and outcome; avoid a mysterious teaser",
        "Use concrete features and workflows rather than broad claims",
        "Show the interface, output, or result in at least one screenshot",
        "Disclose pricing and platform limits when you know them",
        "Complete the maker profile so visitors know who stands behind the product",
      ],
    },
    {
      id: "links",
      navTitle: "Directory links",
      title: "Check what the link buys",
      summary:
        "Follow the public link on a phone. Paid placement can buy exposure to readers, and the publisher should identify paid links appropriately. Treat promises about a future authority score separately from the traffic you can measure.",
      paragraphs: [
        "For a new site, the useful goal is broader than a Domain Rating number. Build accurate citations, earn mentions from real communities, publish resources people want to reference, and turn directory visitors into users. Domain Rating is a third-party comparison metric, not a Google score, and no legitimate directory can guarantee that one listing will raise it.",
      ],
    },
    {
      id: "launch",
      navTitle: "Submission order",
      title: "Stagger the submissions",
      summary:
        "Set one listing live, test its link, and answer questions before sending the next. Keep a record of the public URL and how to edit it. You’ll need both when pricing or browser support changes.",
      paragraphs: [
        "Treat Product Hunt as one possible launch channel, not the entire plan. A Product Hunt alternative or complementary directory can provide a different audience, a permanent category page, or a slower discovery window. Reuse the facts from your source pack, but rewrite the opening to match each community and never manufacture votes or reviews.",
      ],
      bullets: [
        "Day 1: publish and test your own landing page and analytics",
        "Example: for a small scheduling app, assign one maker to reply to launch comments and one to check the signup flow. Record visits and completed registrations separately; a click is not a customer.",
        "Day 2–3: submit to one primary launch platform and answer feedback",
        "Day 4–7: add relevant product, startup, and app directories",
        "Week 2: approach niche communities, newsletters, and resource pages",
        "Monthly: refresh accurate listings and record traffic or conversions",
      ],
    },
    {
      id: "measure",
      navTitle: "Measuring referrals",
      title: "Follow visits through to use",
      summary:
        "Choose an action that matters, such as making a deck and returning to review it. Read visits, first use, and repeats together. Save the observation dates so the second listing gets as much time as the first.",
      paragraphs: [
        "Record the directory, listing URL, publication date, referral visits, engaged visits, registrations, and paid conversions. A directory that sends ten well-matched visitors can be more valuable than one that sends a thousand people who immediately leave.",
        "Use those results to improve the next submission. If people click but do not sign up, the listing may promise something the landing page does not explain. If a listing earns impressions but few clicks, improve the name, tagline, screenshot, or category fit. Keep the pages that create value and stop spending time on directories with no relevant audience.",
      ],
    },
    {
      id: "compare-three-possible-listings-before-you-submit",
      title: "Compare three candidates",
      summary:
        "Open a broad launch directory, a teacher marketplace, and an extension catalog. Check audience, submission work, and how updates happen. The hour spent making a sample lesson might help both the marketplace listing and your own site.",
      paragraphs: [
        "Check the destination and maintenance options. A listing that only accepts an app store URL will need different screenshots and instructions from one that points to your web demo. Find out whether you can update the entry after publication, how the publisher handles pricing changes, and which fields a moderator verifies. Look at several recent entries to see whether descriptions and images remain legible. If you cannot confidently explain why a language learner would browse that directory, put the submission on hold.",
        "Give yourself a small time budget and rank the three by fit, effort, and learning opportunity. The teacher marketplace may require a lesson example, taking an hour to prepare. That work could still be worthwhile if the example also improves your website. A five-minute submission to an unrelated catalog costs little upfront but creates a public record you may have to correct later. The budget should include maintaining the listing after a browser update or a change in supported languages.",
      ],
    },
    {
      id: "adapt-the-same-product-facts-for-two-different-readers",
      title: "Change the example for the reader",
      summary:
        "Show a teacher how to assign the exercise. Show an extension shopper the browser interaction and supported versions. Keep the facts and pricing consistent across both listings.",
      paragraphs: [
        "For the extension catalog, start with the actual interaction in the browser. Name the supported browsers, explain where saved words go, and say what happens on pages where selection is unavailable. Choose a screenshot that shows the highlighted phrase and the resulting card at a readable size. Keep the underlying product facts identical to the classroom listing. You are answering different purchase questions from two people trying to accomplish different jobs with the same software.",
        "Before publishing either entry, read the mobile preview and follow the destination in a signed-out browser. If a visitor lands on a desktop-only installation screen from their phone, give them a useful path such as trying a sample lesson or opening instructions for their computer. A tracking label can tell you someone arrived. Only walking through the handoff will tell you what that person was able to accomplish.",
      ],
    },
    {
      id: "decide-whether-to-renew-a-paid-placement",
      title: "Decide whether to pay again",
      summary:
        "If two returning learners came from each directory, compare the fee, preparation time, and fit of those learners. Before renewing, check whether either cohort included teachers who won’t try the extension until their next lesson.",
      paragraphs: [
        "Record the dates and the exact exposure a placement buys. A one-week homepage feature has a different purpose from a permanent entry in an education category. Get the final listing URL, confirm the description, and note any way the directory reports activity. Set a review date after a visitor has had time to try the extension in a real lesson. A teacher may save it on Friday and introduce it the following Tuesday, so a same-day signup report will miss part of the story.",
        "As an illustrative review, suppose one directory sends forty visits, six people make a deck, and two return to review it. Another sends eight visits, three people make a deck, and two return. Both led to two returning users in that observation window. Before paying for either again, check the fee, the time spent preparing it, and whether the returning visitors actually fit your intended audience. Small samples do not establish which directory will perform better next month. They can justify a specific follow-up with a publisher or one more carefully tracked run.",
        "Keep a maintenance row for each live listing with its owner, last verification date, edit link, and next reason to revisit. When support for a browser ends, update the entries that promise it first. If you change your primary domain, test redirects from published links while preserving legitimate referral tags. A complete directory program leaves accurate information for the next learner who finds it months after your launch announcement has disappeared.",
      ],
    },
  ],
  faqs: [
    {
      question: "Where can I submit my product or app?",
      answer:
        "Start with a launch platform, a curated product directory such as Shipyard, and two or three niche directories that match your product category or audience. Add more only when their visitors and listing quality are relevant.",
    },
    {
      question: "Should I use the same description on every directory?",
      answer:
        "Keep product facts consistent, but adapt the opening, examples, and category language to the directory's audience. Repeating a thin paragraph everywhere gives visitors little reason to trust or remember the listing.",
    },
    {
      question: "Do product directory links improve SEO?",
      answer:
        "They can support discovery, referral traffic, brand consistency, and natural mentions. A link does not guarantee rankings or a Domain Rating increase, and paid links should be marked as sponsored.",
    },
    {
      question: "Can I submit a product for free on Shipyard?",
      answer:
        "Yes. Shipyard offers a free public product listing with standard directory discovery. Optional paid plans add clearly labelled visibility and analytics features.",
    },
  ],
  relatedSlugs: ["startup-landing-page", "startup-backlinks-domain-rating"],
  editionDate: "2026-07-07",
} satisfies GuideContent
