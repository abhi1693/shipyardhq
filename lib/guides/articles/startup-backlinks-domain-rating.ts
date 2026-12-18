import type { GuideContent } from "../types"

export default {
  slug: "startup-backlinks-domain-rating",
  eyebrow: "Startup SEO",
  title: "Startup Backlinks and Domain Rating Guide",
  metaDescription:
    "Learn how startups can earn useful backlinks, understand do-follow links and Domain Rating, and build search authority without risky link shortcuts.",
  lede: "An editor asks for a transcript sample they can share with readers. Someone else offers a higher Domain Rating for a fee. Which conversation could put your product in front of an actual buyer?",
  example: {
    title: "A resource an editor could cite",
    rows: [
      {
        label: "Input",
        text: "A short audio clip you have permission to share.",
      },
      {
        label: "Comparison",
        text: "The same passage exported as plain text and as timestamped captions.",
      },
      {
        label: "Useful detail",
        text: "Let the reader download both and see which preserves timing when they edit it.",
      },
    ],
  },
  directAnswer:
    "Give one relevant writer a reason to send readers to a particular page. A buyer should get something useful even if they never sign up.",
  cover: "/guides/startup-backlinks-domain-rating.webp",
  updatedAt: "2026-12-11",
  factCheckedAt: "2026-12-11",
  sources: [
    {
      title: "Google: Qualify outbound links",
      url: "https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links",
      supports:
        "Paid links should be qualified as sponsored; ordinary links need no special dofollow attribute.",
    },
    {
      title: "Ahrefs: What Domain Rating measures",
      url: "https://ahrefs.com/seo/glossary/domain-rating",
      supports:
        "Domain Rating is Ahrefs’ proprietary measure of backlink-profile strength.",
    },
  ],
  sections: [
    {
      id: "basics",
      navTitle: "Backlink basics",
      title: "Follow the reader",
      summary:
        "Open a referring page and click through. Does the visitor reach the example, tool, or answer the publisher described? A relevant link can deliver a customer long before any authority metric changes.",
      paragraphs: [
        "For an early startup, a good backlink often comes with context: the product name, category, audience, and reason it is useful. That context can send better referral traffic and reinforce a consistent brand description across the web.",
      ],
    },
    {
      id: "dofollow",
      navTitle: "Types of links",
      title: "Understand “do-follow”",
      summary:
        "An ordinary editorial link needs no special do-follow attribute. A paid link should be qualified as sponsored. People can follow either one, so evaluate a paid placement by the audience and outcome it can deliver.",
      paragraphs: [
        'Example: a paid placement link can use <a href="https://example.com" rel="sponsored">Example product</a>. An unpaid editorial link needs no rel="dofollow" attribute. These labels describe the relationship; they do not promise ranking credit.',
        "“Do-follow” is a popular name for an ordinary web link. There is no special dofollow setting that a publisher has to add. A publisher may instead label a link nofollow when it does not want to endorse the destination, or sponsored when payment or another commercial arrangement influenced the link.",
        "A paid placement should not be sold as guaranteed search authority. Google asks publishers to qualify paid links, and responsible directories follow that rule. Shipyard marks paid direct website links as sponsored. The placement is designed to create relevant visibility and referral visits, not to sell a secret ranking shortcut.",
      ],
      bullets: [
        "Ordinary link: a normal editorial link chosen without payment",
        "Nofollow link: a link the publisher does not want to treat as an endorsement",
        "Sponsored link: a link connected to advertising, payment, or promotion",
        "Referral link value: real visitors can still use any working link",
      ],
    },
    {
      id: "dr",
      navTitle: "Domain Rating",
      title: "Put Domain Rating in context",
      summary:
        "DR is Ahrefs’ measure of backlink-profile strength. It is not a Google score, and no single listing can guarantee an increase. Review it alongside relevant visits, search impressions, and actual product use.",
      paragraphs: [
        "A higher score does not automatically mean more customers or better rankings. A starting site should pair link growth with relevant search impressions, qualified referral visits, sign-ups, and revenue. That keeps the team focused on business value instead of chasing a badge.",
      ],
    },
    {
      id: "earn",
      navTitle: "Earning mentions",
      title: "Make something worth citing",
      summary:
        "Start with a question customers keep asking. Publish an example they can inspect, a calculation they can repeat, or a template they can take away. A writer should be able to explain why the resource belongs in their article.",
      paragraphs: [
        "Find someone who already writes about the problem your resource solves. Send a short note explaining the resource and why it helps their audience. Do not demand a link, hide the commercial relationship, or send hundreds of identical messages. A small number of relevant conversations is a more durable strategy.",
      ],
      bullets: [
        "Original data or a transparent benchmark from your product's market",
        "A free calculator, generator, checklist, template, or reference page",
        "A well-researched answer to a narrow problem in your category",
        "A customer story with specific process and outcome details",
        "Integration documentation that helps users connect two products",
      ],
    },
    {
      id: "directories",
      navTitle: "Product directories",
      title: "Check the directory audience",
      summary:
        "Look at the category and its recent entries. An accurate product profile helps buyers compare options. If the sales pitch only describes a link metric, ask who reads the listing and where they go next.",
      paragraphs: [
        "A directory listing may contribute to a broader authority-building program, but it should not be presented as a guaranteed DR boost. The strongest outcome is that the right person discovers the product, uses it, and later mentions it in a review, resource page, article, integration guide, or community discussion.",
      ],
    },
    {
      id: "plan",
      navTitle: "30-day backlink plan",
      title: "Spend a month on one asset",
      summary:
        "Publish the resource first. Then check a few relevant profiles, contact people already covering the problem, and review the visits the mentions produced. Give the resource a stable URL and someone who owns updates.",
      paragraphs: [
        "Track published mentions, referral visits, conversations, and search impressions. Review the links for relevance and accuracy, not only authority score. Repeat the type of work that creates useful visits or relationships, and decline offers that promise instant rankings through undisclosed paid links.",
      ],
      bullets: [
        "Week 1: publish a useful asset and improve the product landing page",
        "Week 2: complete five to ten relevant directory and partner profiles",
        "Week 3: contact customers, integration partners, and focused publications",
        "Week 4: measure results, update weak pages, and plan the next asset",
      ],
    },
    {
      id: "build-one-resource-another-publisher-can-check",
      title: "Make the comparison reproducible",
      summary:
        "Use the same clip for each export. Include the settings, a sample download, and one tradeoff an editor can verify. Date the test so someone returning after a product update knows what they are looking at.",
      paragraphs: [
        "Give the resource a stable address and an owner. Put the test date, product version, and relevant settings near the example. Keep the page usable without an account if you want someone to cite it as a reference. Check it on a phone and with downloads disabled so readers can still see the central finding. If you later improve export behavior, update the example and say what changed. A trusted reference is useful long after the week you first mention it.",
        "A table on its own may conceal important tradeoffs. For example, an export that retains every timestamp can still be awkward to paste into a newsletter. Add a small example of what the editor receives and one situation where another format is preferable. You can describe your own product accurately and acknowledge where a simpler workflow works just as well. Journalists, educators, and customers have a reason to share resources that help readers make a sound choice.",
      ],
    },
    {
      id: "send-an-editorial-suggestion-with-a-specific-destination",
      title: "Pitch the gap in one note",
      summary:
        "Mention the exact passage the sample would help explain and disclose that you make the tool. Offer the resource and leave the editorial decision to the publisher. A factual correction can improve the page even without a mention.",
      paragraphs: [
        "Disclose your connection to the product. If the editor wants to try the exports, provide the sample and offer to answer a factual question. Avoid conditioning help on a link or insisting on particular link text. A publisher may prefer to name your company, cite another source, or leave their guide as it is. A useful response might even be a correction to your comparison. Document that correction alongside referral outcomes so the project improves even when a mention never appears.",
        "When a partner already has a real integration with your product, propose documentation for the shared workflow. Include the prerequisites on each side, the point at which the handoff happens, what a successful export looks like, and a common error readers can correct. Ask someone at the partner to verify their half. A customer who completes the workflow is a meaningful outcome for both teams. The link in the instructions then serves an obvious purpose independent of any search metric.",
      ],
    },
    {
      id: "review-what-each-mention-actually-delivered",
      title: "Choose the next question",
      summary:
        "Look at what referred readers downloaded and what they asked. Seven visits from a partner’s export guide may uncover a specific integration need. Use those questions to decide which example to build next.",
      paragraphs: [
        "Create a simple ledger with the referring page, its destination on your site, the audience, and the date first observed. Keep separate columns for paid placements and independent editorial mentions. If you see a traffic spike, open the referring page and follow the link before attributing a sale. A page about free transcription can attract many people who need a one-time transcript. A small partner guide might send a few teams that already have interview archives and need recurring exports.",
        "Consider a month when an industry newsletter sends fifty readers and a partner support article sends seven. If readers of the support article download the format comparison and two ask about integrating exports, you have learned something about intent. You still need to determine whether those teams become customers. Preserve the small counts and describe the context. Adding the two channels together and dividing signups by all visits would conceal the difference that makes the data useful.",
        "Check the resource after a redesign. A missing download can make an old citation useless while the link itself still returns a successful page. Test the example, follow redirects, verify that the main explanation is public, and keep a note of any retired files. Contact the referring publisher only when there is a substantive correction or a genuinely better destination. You can repair most broken handoffs on your own site without asking someone else to do maintenance for you.",
        "Choose the next month’s work by looking at unanswered reader questions. If three editors ask how to preserve speaker names, that could justify a focused addition with another downloadable example. If several unrelated directories offer to sell an authority increase but none can explain who reads the listing, there is little reason to spend your limited writing budget there. The work you own should keep helping the next visitor even if an SEO tool never reports a change.",
      ],
    },
  ],
  faqs: [
    {
      question: "Does a do-follow link guarantee higher rankings?",
      answer:
        "No. An ordinary link can be one useful signal, but rankings depend on relevance, page quality, competition, technical access, and many other factors. No publisher can guarantee a result from one link.",
    },
    {
      question: "Can a product directory increase Domain Rating?",
      answer:
        "A relevant directory may become part of a healthy backlink profile and can create referral discovery. Domain Rating changes depend on the tool's own index and scoring, so a specific increase should never be promised.",
    },
    {
      question: "Are sponsored links useless?",
      answer:
        "No. A sponsored link can still send qualified visitors, support a campaign, and help people move from a directory to your product. The sponsored label simply makes the commercial relationship clear to search engines.",
    },
    {
      question: "What backlinks should a new startup pursue first?",
      answer:
        "Start with relevant product and industry directories, partner or integration pages, real customer mentions, founder profiles, and editorial resources that genuinely help your target audience.",
    },
  ],
  relatedSlugs: [
    "submit-product-to-directories",
    "new-website-search-indexing",
  ],
  editionDate: "2026-09-15",
} satisfies GuideContent
