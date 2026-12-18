import type { GuideContent } from "../types"

export default {
  slug: "product-launch-checklist",
  eyebrow: "Launch planning",
  title: "Product Launch Checklist for Apps and Startups",
  metaDescription:
    "Plan an app, SaaS, or startup launch with a practical checklist for positioning, product directories, launch-day outreach, and post-launch growth.",
  lede: "You’ve scheduled the announcement. A volunteer opens the invitation on their phone and sees yesterday’s shift. Catch that on rehearsal day, while you can still move the launch.",
  example: {
    title: "A launch-day go/no-go check",
    rows: [
      {
        label: "Start outside",
        text: "Follow the exact public announcement link with a fresh account.",
      },
      {
        label: "Finish the handoff",
        text: "Create a rota, send a test invitation, change a shift, and check the recipient’s phone.",
      },
      {
        label: "Call the release",
        text: "Pause if private details leak or the wrong shift arrives. Assign someone to repeat the check after the fix.",
      },
    ],
  },
  directAnswer:
    "Choose the one journey your launch promises. Let a person outside the project run it all the way to the recipient.",
  cover: "/guides/product-launch-checklist.webp",
  updatedAt: "2026-12-11",
  factCheckedAt: "2026-12-11",
  sources: [
    {
      title: "Product Hunt: Launch guide",
      url: "https://www.producthunt.com/launch",
      supports:
        "Preparation, submission, and community follow-up for a Product Hunt launch.",
    },
    {
      title: "Google Analytics: Campaign URL parameters",
      url: "https://support.google.com/analytics/answer/10917952",
      supports: "Consistent campaign labels help distinguish launch channels.",
    },
  ],
  sections: [
    {
      id: "positioning",
      navTitle: "Audience and outcome",
      title: "Pick one audience",
      summary:
        "Finish this sentence with a job someone can demonstrate. “A volunteer coordinator can send each person their updated shifts.” Use that promise to decide what belongs in the announcement.",
      paragraphs: [
        "Turn that positioning into a plain headline, a one-sentence explanation, and three supporting points. These become the foundation for your homepage, directory descriptions, launch posts, email, and demo. Specific language makes it easier for people and search engines to understand where the product fits.",
      ],
      bullets: [
        "Audience: the role, team, or type of customer you serve",
        "Problem: the costly, slow, confusing, or risky current situation",
        "Outcome: what becomes easier or better after using the product",
        "Proof: a demo, example, result, customer quote, or transparent limitation",
      ],
    },
    {
      id: "destination",
      navTitle: "Landing page",
      title: "Test the destination",
      summary:
        "Open the public link while signed out. Check the offer, price, signup, verification, and return path on a phone. A successful signup still leaves work to do if the organizer lands in an empty dashboard.",
      paragraphs: [
        "Add basic trust signals: an identifiable company or maker, a working contact address, privacy and terms pages, accurate product screenshots, and honest claims. If the product is early, say what works today and what is still planned. Clear limits build more trust than inflated promises.",
      ],
      bullets: [
        "Headline and explanation match the launch post",
        "Primary call to action works without hidden steps",
        "Mobile layout, page speed, forms, and checkout are tested",
        "Pricing, free trial, waitlist, or demo process is clear",
        "Analytics records visits, sign-ups, and important actions",
      ],
    },
    {
      id: "assets",
      navTitle: "Launch assets",
      title: "Pack the evidence",
      summary:
        "Put the launch URL, current price, a screenshot of an actual result, and a short demo in one place. Give each asset an owner so a teammate can correct a stale claim before it spreads.",
      paragraphs: [
        "Screenshots should demonstrate a workflow or outcome. Captions can explain what the visitor is seeing and who benefits. Avoid making every image a promotional poster; someone comparing products needs evidence of how the product works.",
      ],
    },
    {
      id: "channels",
      navTitle: "Launch channels",
      title: "Choose channels you can staff",
      summary:
        "Reach a small group of real organizers first. Reserve broader announcements until someone completes the promised job. A support inbox you can answer is worth more on launch day than another scheduled post.",
      paragraphs: [
        "Product Hunt may fit the plan, but it does not need to carry the entire launch. A Product Hunt alternative such as Shipyard can give the product another launch surface, category discovery, and an ongoing listing. Follow each community's rules and contribute context instead of dropping the same link everywhere.",
      ],
      bullets: [
        "Owned: website, email list, product users, and founder social accounts",
        "Community: Product Hunt or alternatives, forums, and founder groups",
        "Directory: product, app, SaaS, AI, developer, or industry listings",
        "Earned: newsletters, podcasts, resource pages, and customer mentions",
        "Partner: integrations, agencies, investors, and complementary products",
      ],
    },
    {
      id: "launch-day",
      navTitle: "Launch day",
      title: "Keep a human at the inbox",
      summary:
        "Save the exact question behind every stuck invitation. Reply with one step the organizer can take and record whether it worked. If the core journey breaks, pause the remaining announcements.",
      paragraphs: [
        "Keep a short incident list for broken links, slow pages, email failures, and unclear copy. Assign one owner for each problem, even if the whole team is one person. Fast, calm fixes protect the launch more than trying to make every public metric look perfect.",
      ],
    },
    {
      id: "after",
      navTitle: "The next two weeks",
      title: "Follow the first users back",
      summary:
        "Check whether organizers returned to update a real event. Ask what they did instead if they stopped. Review the event calendar before counting someone with no upcoming shifts as lost.",
      paragraphs: [
        "Review traffic by source alongside registrations, activation, conversations, and revenue. Keep investing in channels that attract the intended audience. A launch with modest traffic and several retained users is more useful than a large spike with no engagement.",
      ],
      bullets: [
        "Within 24 hours: fix broken journeys and reply to high-intent questions",
        "Within 3 days: contact sign-ups who asked for help or a demo",
        "Within 1 week: improve onboarding and publish an FAQ or guide",
        "Within 2 weeks: compare channels by engaged visits and conversions",
        "Monthly: update permanent listings and share meaningful product progress",
      ],
    },
    {
      id: "run-a-launch-rehearsal-with-a-stranger-to-the-project",
      title: "Rehearse a late change",
      summary:
        "Give a new tester four shifts, two volunteers, and one last-minute edit. Have the recipient check the new time. Write down where the tester needed help so a second person can repeat the rehearsal unaided.",
      paragraphs: [
        "Prepare the environment they will actually encounter. A founder who is already signed in might miss that a verification email opens the generic dashboard instead of the unfinished rota. A volunteer using the invitation on mobile might see the change correctly while the organizer’s export still contains yesterday’s time. Follow the task through to its recipient. Record the expected result for each role so a second person can repeat the rehearsal after you make a fix.",
        "Give the team a clear release decision. A typo in an optional tooltip can wait. An invitation revealing another volunteer’s contact information blocks the release. A temporary limitation, such as support for one time zone, can be acceptable if your first audience fits and the product explains it before people enter their shifts. Write down who can pause announcements and which user journey must pass again before you restart. Decide this while everyone is calm and before a scheduled post goes out.",
      ],
    },
    {
      id: "build-a-run-sheet-a-solo-founder-can-actually-use",
      title: "Write the run sheet",
      summary:
        "Before launch, pick who checks the first successful rota, who watches incoming questions, and who can delay the next post. If all three are you, leave enough time between announcements.",
      paragraphs: [
        "Divide launch day by decisions, not by every minute on the clock. An hour before the announcement, check the production destination and a fresh invitation. After the first small group arrives, inspect the first successful rota and the help inbox. Release the next announcement when you can handle another batch of questions. Choose one place to record incidents and one person responsible for deciding which messages get delayed. For a solo founder, that may mean scheduling fewer channels so you can stay with the users who already arrived.",
        "Keep replies for a handful of foreseeable questions within reach. A coordinator might ask whether volunteers need accounts, what happens when an invitation expires, and how to correct a shift after sending it. A good reply has a direct answer, one action the user can take, and a way to reach you if the result differs. Try every link from an account with the recipient’s permissions. Save the exact question when your prepared answer misses the point. It may be the clearest wording for tomorrow’s help page.",
        "If the core journey breaks, give users a practical update. Say what is affected, when you noticed it, what they can safely do with their existing work, and when you expect to check back. Pause the announcement you control. Keep a list of people who explicitly asked to be notified of the fix, verify the recovery with a fresh account, and follow up. A founder does not need a large incident team to tell a volunteer coordinator whether they should resend tonight’s invitations.",
      ],
    },
    {
      id: "write-a-launch-review-that-changes-next-week",
      title: "Choose next week’s fix",
      summary:
        "Suppose twelve organizers made a rota and five sent it. Find one person who stopped before sending and learn why. Fix the first repeatable obstacle, then watch a new organizer try again.",
      paragraphs: [
        "Set aside half an hour once the first wave has had time to complete the job. Put the expected journey next to the observed one. For example, twelve organizers may create a rota, eight add shifts, five send an invitation, and three volunteers accept. Check that the events mean what their labels suggest and that all three volunteers belong to real test-excluded accounts. Then read the questions from the five organizers who stopped before sending. Their obstacle might be timing, uncertainty about who receives the invitation, or a missing way to preview the schedule.",
        "Give each conclusion an evidence label in plain English. You saw one organizer abandon an invitation after a misleading warning. Two other organizers told you they had no event until next month. You suspect the warning is discouraging more people, but have not observed that yet. A reasonable next step is to rewrite the warning, test it with a fresh organizer, and check back near the next event for the other two. A decision to buy a second week of promotion would require different evidence.",
        "Save the final run sheet, the message that attracted a suitable organizer, and one improvement you would make before another announcement. Discard stale boilerplate and date any example prices or feature claims. Your next launch may be a new integration or a wider release of the same product. The most useful record will say which journey worked, for whom, and under what conditions someone should be willing to repeat it.",
        "A practical closeout is a short note written to next month’s version of you. Include the exact entry link, the first independent success, the most serious failure, and the person who can verify the fix. Attach a sample output made with invented details. When you return later, you can reconstruct the actual experience instead of trying to remember which screenshot or spreadsheet was authoritative.",
      ],
    },
  ],
  faqs: [
    {
      question: "How long should I prepare for a product launch?",
      answer:
        "A small product can often prepare in two to four weeks if the core experience already works. Use the time to test the journey, prepare assets, recruit early users, and schedule a focused channel mix.",
    },
    {
      question: "Is Product Hunt required for a startup launch?",
      answer:
        "No. Product Hunt is one channel. You can combine customer outreach, product directories, niche communities, partners, content, and a Product Hunt alternative based on where your audience actually spends time.",
    },
    {
      question: "What should I measure on launch day?",
      answer:
        "Measure source visits, engaged visits, registrations, activation, conversations, and paid conversions. Votes and page views are useful context, but they do not replace evidence that relevant people understand and use the product.",
    },
    {
      question: "When should I submit to product directories?",
      answer:
        "Prepare listings before launch, then publish them in a focused sequence around launch week. Return after launch to improve the description, screenshots, pricing, and proof.",
    },
  ],
  relatedSlugs: ["user-onboarding-first-value", "launch-analytics-plan"],
  editionDate: "2026-06-24",
} satisfies GuideContent
