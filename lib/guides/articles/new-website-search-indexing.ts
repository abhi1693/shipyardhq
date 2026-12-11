import type { GuideContent } from "../types"

export default {
  slug: "new-website-search-indexing",
  eyebrow: "Technical SEO",
  title: "Why your new website isn’t showing up on Google",
  metaDescription:
    "Diagnose a missing launch page with URL Inspection, canonical checks, internal links, and a sitemap. Learn what to do when a page is indexed but gets few visits.",
  lede: "Your studio homepage appears on Google. The piano room you can book this Friday is missing. Before changing a headline, find out which version of that room page Google actually saw.",
  example: {
    title: "Three checks for one missing URL",
    rows: [
      {
        label: "Open it signed out",
        text: "Record the final address and what a musician can read without an account.",
      },
      {
        label: "Inspect the indexed version",
        text: "Note the last crawl date and Google’s selected canonical, when available.",
      },
      {
        label: "Test the live page",
        text: "Check whether today’s public version is accessible after your fix.",
      },
    ],
  },
  directAnswer:
    "Keep those dates together. Yesterday’s crawl and today’s successful live test can both be correct.",
  sections: [
    {
      id: "start-with-one-url-and-one-question",
      title: "Pick the page and the query",
      summary:
        "Copy the exact room URL from your public listing. Write down what you expected to find it for. A private booking link and a public page about piano practice rooms need different treatment.",
      paragraphs: [
        "Open the exact address from the published listing in a private browser window. Record the final URL after any redirects, the title, the main heading, and the first useful information someone can read. Check whether a visitor can see room capacity, equipment, location, and how to book. If the page opens as a blank calendar that only fills after login, the founder and the public are seeing different products. Fix the public experience before spending time rewriting the title for search.",
        "Keep a small log. Include the URL, when you published or changed it, what an anonymous visitor receives, and what Search Console last reported. The last crawl in an inspection report may predate this morning’s fix. Without those dates it is easy to undo a correct change because you are looking at old evidence. Repeat the same investigation for the homepage and one other public page to see whether the issue affects a single room or the entire domain.",
      ],
    },
    {
      id: "separate-access-problems-from-missing-content",
      title: "Read the page as a stranger",
      summary:
        "Look for a sign-in redirect, error response, crawl block, or indexing instruction. Private reservations belong behind access controls. Keep the public room description readable even when the availability calendar is slow.",
      paragraphs: [
        "Review the rules that apply to the public page. A preview environment might intentionally restrict access, while the production domain should allow the room description to be discovered. Check for a robots.txt rule blocking crawling and for indexing instructions such as a noindex meta tag or response header. These controls have different jobs. A crawler that cannot fetch a page cannot reliably see the indexing instruction on it. Review public templates and deployment settings before assuming that an entire domain needs its protections removed.",
        "Protect private reservations and customer details with appropriate access control. Search configuration is a separate concern. The public page can describe the room and offer a booking action while the customer’s reservation remains behind sign-in. For a launch check, use an ordinary anonymous session and verify both sides of that boundary. A room available to the public should be readable. A link copied from a customer’s reservation should still require the appropriate access.",
      ],
    },
    {
      id: "inspect-the-version-google-knows-about",
      title: "Compare the two inspections",
      summary:
        "If the room declares the homepage as its canonical, check whether every room shares that template error. Correct it, test another room, and record the fix date before judging the next indexing report.",
      paragraphs: [
        "Look for a mismatch that explains the observed symptom. Suppose the room page declares the homepage as its canonical URL because a shared template sets the same value everywhere. Your homepage may be indexed and the room page treated as another version of it. Correct the template, then check the live room URL and another room before asking for a recrawl. Submitting the old address repeatedly would give the crawler the same contradictory signals.",
        "Another common case involves address variations. A room may open with and without a tracking query, a trailing slash, and a date selected in the booking widget. Pick the stable page that represents the room. Link to it from the studio directory and include it in the sitemap. Keep booking state where it helps the visitor. A fresh calendar view for each day rarely needs its own search landing page unless you genuinely publish distinct, durable information at those addresses.",
      ],
    },
    {
      id: "make-the-page-easy-to-discover-internally",
      title: "Give it a path from the homepage",
      summary:
        "Click from the studio homepage to the room directory and then to the piano room. Use a stable link people can share. Check that the live sitemap lists that address with the production hostname.",
      paragraphs: [
        "Build a sitemap from your canonical public destinations and submit it through Search Console. Check the actual served sitemap after deployment. Look for an old preview hostname, room URLs that redirect to login, entries for rooms you removed, or missing links for newly published rooms. A sitemap is a discovery aid. It cannot turn an unavailable or unhelpful page into a good search result. For a small site, manually inspecting the most important handful of URLs often uncovers a shared template error quickly.",
        "If your business already has a relevant profile or partner listing, check where it sends visitors. A music teacher linking directly to the room’s equipment list can help people find the right information. Give the teacher a stable URL that still works when tomorrow’s appointment times change. Focus early outreach on people who would genuinely use the resource. Generating dozens of near-identical city pages gives you more URLs to diagnose without necessarily answering any additional questions.",
      ],
    },
    {
      id: "improve-what-a-visitor-can-learn-on-arrival",
      title: "Answer a musician’s questions",
      summary:
        "Name the instrument, room size, access arrangements, and how to book. Ask a musician planning a duet whether they can choose a room from the page. Their unanswered question is a useful edit.",
      paragraphs: [
        "Eligibility for indexing is a starting point. A piano room listing that says only “Book now” under a large photo leaves a musician guessing about the instrument and facilities. Add the facts a customer would otherwise need to call about. Which piano is in the room? Can two musicians rehearse together? What does a booking include? How does somebody reach the studio with an instrument? Name the person who will update these details when equipment or opening times change.",
        "Use real distinctions across your pages. If two rooms have different acoustics, instruments, or access arrangements, explain those differences plainly. If the only difference is a selectable time slot, one useful room page with a booking control may serve the user better. Check that important facts appear in accessible page content so someone can read them without interpreting an image of a timetable. Provide a useful summary even when the live availability service is temporarily slow.",
        "Have someone unfamiliar with the studio inspect the page on a phone. Give them a specific need, such as an evening duet rehearsal, and ask whether this room fits. Record unanswered questions. Then check Search Console for actual queries over a meaningful period once impressions appear. A musician searching for a staffed recording session may be looking for something you do not offer. Clarifying the difference can improve the quality of visits even if it does not increase raw clicks.",
      ],
    },
    {
      id: "request-a-recrawl-and-read-the-result-in-context",
      title: "Read the next report in context",
      summary:
        "Request a recrawl after a material fix. When the report updates, distinguish an inaccessible URL, an indexed page with few impressions, and a page that receives visits but loses bookings. Each needs a different next step.",
      paragraphs: [
        "After a material fix to a small number of important pages, use URL Inspection to request indexing where available. For a larger set, use the sitemap and maintain working internal links. Google documents that repeated requests for the same address do not make crawling faster. Record the request date and the change you made. Spend your next hour checking another meaningful destination or improving the booking instructions instead of resubmitting the same page.",
        "When you return, compare the last crawl date and selected canonical with your log. If the page is indexed but receives few impressions, investigate whether the topic has demand and whether the page answers that intent well. If it receives impressions but few clicks, review the query, title, and information visible in the result. If it gets visitors who cannot book, test the product journey. Each observation points to a different part of the business and calls for a different response.",
        "Write a short acceptance check for your next deployment. The homepage and one representative room should load anonymously, return the expected content, declare the intended public destination, and remain linked from the directory. The sitemap should include the public page and exclude private reservations. Rerun this check whenever a domain, routing system, or sign-in flow changes. That gives you an early warning before musicians start reporting that the page they saved has vanished.",
      ],
    },
  ],
  faqs: [
    {
      question: "How long does a new page take to appear in Google?",
      answer:
        "There is no fixed deadline or guarantee. Verify the current page, submit important changes through an appropriate discovery path, and compare later inspection results with the actual publication date. A delay alone does not identify a technical fault.",
    },
    {
      question: "Is a successful live URL test enough?",
      answer:
        "It helps establish that Google can access the current version under the conditions tested. The indexing report describes what Google previously processed. Read both, paying attention to dates, and check the selected canonical when the report provides one.",
    },
    {
      question: "Should every filter and date be in my sitemap?",
      answer:
        "Include the canonical public pages you want people to discover. A booking date or tracking parameter often changes the state of a useful room page without creating a distinct search destination. Review the underlying user need before adding those variations.",
    },
    {
      question: "Why does the homepage rank while my product page is missing?",
      answer:
        "Inspect the product URL itself. Check access, internal links, indexable content, and canonical tags. A shared template pointing every page at the homepage can cause this pattern. Once indexing is confirmed, investigate the query and relevance of that specific page.",
    },
  ],
  sources: [
    {
      title: "Google Search Central · Technical requirements",
      url: "https://developers.google.com/search/docs/essentials/technical",
      supports:
        "Minimum access, response, and content requirements for indexing eligibility.",
    },
    {
      title: "Google Search Console · URL Inspection",
      url: "https://support.google.com/webmasters/answer/9012289",
      supports:
        "The distinction between indexed data, a live test, and canonical selection.",
    },
    {
      title: "Google Search Central · Noindex",
      url: "https://developers.google.com/search/docs/crawling-indexing/block-indexing",
      supports:
        "Why the crawler must be able to access a page to read its noindex rule.",
    },
    {
      title: "Google Search Central · Sitemaps",
      url: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview",
      supports: "How sitemaps help discovery and which URLs belong in them.",
    },
    {
      title: "Google Search Central · Request a recrawl",
      url: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl",
      supports: "When to request a recrawl and what a request can accomplish.",
    },
  ],
  editionDate: "2026-08-19",
  updatedAt: "2026-12-11",
  relatedSlugs: ["startup-landing-page", "startup-backlinks-domain-rating"],
  cover: "/guides/new-website-search-indexing.webp",
} satisfies GuideContent
