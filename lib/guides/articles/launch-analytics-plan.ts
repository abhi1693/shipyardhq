import type { GuideContent } from "../types"

export default {
  slug: "launch-analytics-plan",
  eyebrow: "Launch analytics",
  title: "A launch analytics plan for your first customers",
  metaDescription:
    "Define activation events, tag launch links, test retries, and read a small funnel. Follow one booking from campaign click to an accepted lesson.",
  lede: "Twenty tutors sign up. Twelve publish a booking page. Four accept a lesson. What should you fix before you pay to reach the next twenty tutors?",
  example: {
    title: "One launch, three useful counts",
    rows: [
      {
        label: "Setup",
        text: "12 of 20 eligible workspaces published a booking page.",
      },
      {
        label: "Demand",
        text: "5 of those 12 received a student request.",
      },
      {
        label: "Delivered value",
        text: "4 of the original 20 accepted a request.",
      },
    ],
  },
  directAnswer:
    "Keep the denominators attached. Four tutors accepted at least one request. To understand why the others stopped, look at the step where each workspace dropped out.",
  sections: [
    {
      id: "choose-a-decision-before-you-choose-events",
      title: "Choose next week’s decision",
      summary:
        "Write the question first. “Can a new tutor publish within seven days?” tells you who to count and how long to wait. Decide whether one customer with three workspaces should appear once or three times.",
      paragraphs: [
        "Give each question one row in your measurement plan. For each question, name the event, the unit you count, the time window, and the decision it can inform. “Did tutors complete setup within seven days of creating a workspace?” has a denominator and a deadline. “How is launch going?” does not. Decide where a tutor with three workspaces belongs. If your buyer and subscription are tied to a workspace, reporting unique browser sessions as though they were customers will be misleading from day one.",
        "Write one example that should count and one that should be excluded. A tutor publishing their page to a real public address counts as setup. Saving a draft, previewing a sample, or an employee running a rehearsal does not. Keep the examples next to the definition so a developer, marketer, and founder can resolve the same borderline case without three different dashboard answers.",
      ],
    },
    {
      id: "trace-a-single-booking-from-arrival-to-confirmation",
      title: "Count a completed booking",
      summary:
        "Trace one request from a student’s click to a saved booking. Record the successful save once. A double click, a retry, or a reloaded confirmation page can all belong to the same lesson.",
      paragraphs: [
        "Give each event a short definition in language the team can repeat. For example, booking_requested means a student request was accepted and stored by the application. Its properties might include a stable internal booking identifier, workspace identifier, and whether the workspace belongs to a test account. Keep only the properties needed for the question. Student names, lesson notes, phone numbers, and email addresses do not belong in a launch analytics payload. A general event stream is a poor place to store material somebody supplied to arrange a lesson.",
        "Think through retries. If a slow connection leads to two clicks, the product should still create one legitimate booking when the actions refer to the same request. A replayed delivery from the server should not become a second booking in the report. Count distinct successful records when appropriate. If your analytics provider loses a browser event, the product database may still tell you exactly how many pages were published. Document which source is authoritative for each question and how often you reconcile it.",
      ],
    },
    {
      id: "tag-external-campaigns-consistently",
      title: "Name the source before sending",
      summary:
        "Give each newsletter or partner a consistent source, medium, campaign, and destination. Open the final link yourself. Leave room for unattributed visits when somebody switches devices or forwards the email.",
      paragraphs: [
        "For example, you might use utm_source=tutor_newsletter, utm_medium=email, and utm_campaign=booking_launch on a link provided to a specific newsletter. Open the finished link in a fresh session and follow any redirects through to the landing page. Google Analytics documents campaign URL parameters and their use in acquisition reporting. Use simple consistent values and avoid names or other personal information. Keep internal navigation links free of external campaign labels so the site’s own menu does not appear to be a fresh marketing source.",
        "Record what you cannot observe reliably. Someone may read the newsletter on a phone and create their workspace on a laptop later. A recipient may forward the link to a colleague. A customer may decline optional measurement. Keep an unattributed category. Ask a short voluntary “How did you hear about us?” question if the answer would change a spending decision. Preserve it as self-reported context. Forcing every customer into the last observed source creates precision the journey does not support.",
      ],
    },
    {
      id: "test-the-event-trail-before-inviting-customers",
      title: "Rehearse a failure",
      summary:
        "In a test workspace, submit an invalid form, retry a successful request, and reload the receipt. Compare events to the bookings you actually stored. The product should still work when optional measurement is declined.",
      paragraphs: [
        "Run a rehearsal with a clean tutor workspace and a separate student session. Keep two lists, one for what you did and one for what analytics received. Include successful setup, a rejected form submission, refreshing a success page, and retrying after a temporary connection failure. A valid expectation might be one published page and one stored lesson request. Three clicks and two confirmation page views can still correspond to just one real request. Check the actual properties as well as the event names.",
        "Use your provider’s debugging tools to inspect a test device. In GA4, DebugView can show events from a device in debug mode. Developer tooling can help you see an event leave the browser, while a later report may apply filters, processing, or a different date boundary. Write down what you verified at each layer. A working debug event establishes that the implementation emitted something. It does not prove the production report counts eligible paying accounts correctly.",
        "Repeat part of the test with measurement declined or blocked. The booking should still function normally. Do not try to defeat the user’s choice to fill a reporting gap. Compare aggregate operational records with the subset visible in optional analytics at a level appropriate to your service. If twelve workspaces exist and only nine appear in the acquisition report, investigate test accounts, reporting delays, and consent differences before assuming three tutors disappeared from the product.",
      ],
    },
    {
      id: "read-a-small-funnel-without-overclaiming",
      title: "Find the exact drop-off",
      summary:
        "Only compare tutors who had the full seven days. If eight never published, check whether any hit the same weekend-hours error. One reproducible failure is enough reason to fix a field.",
      paragraphs: [
        "Before comparing that week with another, check the age of the later cohort. A workspace created yesterday has had fewer opportunities to share a page and receive a request. Also check whether a new partner brought tutors who schedule monthly group lessons instead of weekly individual sessions. A change in the audience can alter the result even if the product behaves exactly as before. At low volume, report counts alongside rates and inspect individual failure paths with appropriate permission.",
        "Ask what would alter your next action. Suppose eight tutors never published. Three tried to set weekend hours and encountered a reproducible validation error. Fix the error and retest it. The other five may need interviews, a clearer explanation, or simply more time. Avoid treating the whole group as evidence that tutor acquisition is poor. Similarly, the fact that four workspaces accepted a request does not tell you that four tutors taught and were paid for a lesson.",
        "Ask the person who owns the weekend-hours fix to mark its release date on the chart. Count the next eligible workspaces from that date and keep the original twenty in their own row. Otherwise a change in the reporting window can look like a product improvement.",
      ],
    },
    {
      id: "keep-a-decision-log-the-team-can-revisit",
      title: "Write the decision down",
      summary:
        "Record the counts, the time window, and what you’ll change. For a weekend-hours fix, first verify that a new tutor can publish Saturday availability. Later, check whether affected tutors return and use it.",
      paragraphs: [
        "Schedule a short review once the observation window has elapsed. Start with the question you wrote before launch, then report the actual counts, the comparison window, any tracking problems, and the change you recommend. Assign an owner and write what you would expect to observe if the change works. For the weekend-hours fix, an immediate acceptance check is that a fresh tutor can publish weekend availability. A later outcome is whether affected tutors return and publish a usable page.",
        "Track definition changes alongside product releases. If “published” once meant a first public page and later includes every edit, a jump in a time series is predictable and uninformative. Preserve a versioned definition or a clear break in the report. When you cannot reconstruct old events accurately, say which periods can be compared. A small table that people understand is easier to maintain than an elaborate dashboard nobody trusts after the first release.",
        "Close the loop with the people running outreach. Tell the newsletter partner whether their readers reached the promised example and which questions came back. Tell the product team which part of setup failed and how the failure was observed. Choose the next measurement question only after you have acted on this one. That simple division of labor keeps analytics connected to the decisions that brought you to launch week in the first place.",
      ],
    },
  ],
  faqs: [
    {
      question: "Which events should a startup track at launch?",
      answer:
        "Choose a small set that marks arrival, a useful setup outcome, and delivery of value. Specify success conditions and an authoritative source for each. Add diagnostic events when they help explain a real uncertainty in that journey.",
    },
    {
      question: "Should I count users or accounts?",
      answer:
        "Use the unit that matches the question. A team product may need workspace-level setup and renewal measures as well as individual participation. Label the unit in every report, especially when one customer can invite several people or create several workspaces.",
    },
    {
      question: "Why do the database and analytics dashboard disagree?",
      answer:
        "They may count different units, time zones, test accounts, retries, or eligible users. Optional browser measurement may be unavailable. Trace one known successful record through the pipeline and compare definitions before attempting to reconcile the totals.",
    },
    {
      question: "What if I only have ten signups?",
      answer:
        "Show the counts, examine the paths, and talk to people who encountered friction. One reproducible failure deserves a fix even when the sample is too small to rank marketing channels or estimate the size of a conversion improvement reliably.",
    },
  ],
  sources: [
    {
      title: "Google Analytics · Campaign URLs",
      url: "https://support.google.com/analytics/answer/10917952",
      supports: "How campaign URL parameters identify referring sources.",
    },
    {
      title: "Google Analytics · DebugView",
      url: "https://support.google.com/analytics/answer/7201382",
      supports: "Checking events and properties from a device in debug mode.",
    },
  ],
  editionDate: "2026-11-06",
  updatedAt: "2026-12-11",
  relatedSlugs: [
    "product-launch-checklist",
    "customer-retention-cohort-analysis",
  ],
  cover: "/guides/launch-analytics-plan.webp",
} satisfies GuideContent
