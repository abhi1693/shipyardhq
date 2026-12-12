import type { GuideContent } from "../types"

export default {
  slug: "customer-retention-cohort-analysis",
  eyebrow: "Customer retention",
  title: "How to measure customer retention after launch",
  metaDescription:
    "Build a retention cohort by hand, calculate repeat use over eligible cycles, and investigate quiet accounts before choosing what to fix.",
  lede: "A payroll customer hasn’t logged in for three weeks. They run payroll monthly. Calling them lost today could send you chasing a problem that disappears on payday.",
  example: {
    title: "Work one cohort by hand",
    rows: [
      {
        label: "August",
        text: "12 employers complete their first export. Keep those 12 as the starting group.",
      },
      {
        label: "September",
        text: "8 of the 12 export again. First-cycle retention is about 67%.",
      },
      {
        label: "October",
        text: "7 of the original 12 export. Second-cycle retention is about 58%, even if one skipped September.",
      },
    ],
  },
  directAnswer:
    "Use the next real opportunity to do the job as your clock. Mark a pay cycle that hasn’t ended as pending.",
  sections: [
    {
      id: "decide-what-a-return-means-in-this-product",
      title: "Define a useful return",
      summary:
        "For a payroll tool, count an employer completing another pay run. Someone opening last month’s receipt did a different job. Write down both examples so the next person building the report counts the same thing.",
      paragraphs: [
        "Check the premise that there should be a return at all. A one-off event invitation tool can serve a buyer perfectly and never see that buyer again. Its business may depend on referrals, repeat organizers, or a profitable single purchase. For an occasional task, you may need to ask whether the customer chose you the next time the task occurred. Measuring weekly activity because a dashboard offers that view can make a healthy occasional product appear broken.",
        "Write a definition with an example and a near miss. An employer that exported its January file and returns to approve its February file qualifies in a monthly workflow. An employee clicking an old email to download January’s receipt does not demonstrate another pay run. Check your definition against customers who use the tool differently. If some customers run payroll weekly, give them a separate cohort or measure returns by eligible cycle. A single calendar window may serve neither group well.",
      ],
    },
    {
      id: "build-a-cohort-table-you-can-audit-by-hand",
      title: "Make the table inspectable",
      summary:
        "Give each row an employer, first export, next eligible pay cycle, and return result. Count a corrected export once. Account identifiers and dates are enough for this question, so leave salary details out.",
      paragraphs: [
        "Start with a plain spreadsheet. Give each row an internal account identifier, a first successful cycle, the next eligible cycle, and whether another successful export occurred within that window. Exclude internal and duplicate test accounts according to an explicit rule. Count each employer once per eligible window, even if a corrected export is generated three times. Keep personal payroll contents out of the analysis. The question requires an account, a cycle, and a verified result. It does not require salaries or employee details.",
        "Aggregate the rows into a cohort table only after you can explain a few examples by hand. Put starting cohorts down the left and elapsed cycles across the top. Mark a cell pending when the relevant cycle has not ended. A blank with a clear explanation prevents the newest customers from being counted as lost simply because there has been no second payday. If your analytics system offers cohort exploration, compare its inclusion condition, return condition, and dates with the rules in your own worksheet.",
      ],
    },
    {
      id: "work-through-a-small-retention-calculation",
      title: "Keep the original denominator",
      summary:
        "Trace one employer who skipped September and returned in October. They count in an October interval calculation but break a continuous streak. Pick the definition that matches your question before comparing cohorts.",
      paragraphs: [
        "Now suppose four more employers began in September but only two have reached the close of their next pay window when you produce the report. You can wait until the cohort matures or display the eligible subset with its denominator and clearly label the interim view. Do not place two employers who have had no next opportunity in a churn column. An analysis that changes when you wait three days may reflect the calendar more than the product.",
        "Write down whether a return must occur in the specified cycle, in every cycle through that point, or in that cycle or any later one. Those definitions can produce different numbers from the same raw records. An employer that skips a month and comes back illustrates the difference. Choose the one that fits the business question and keep it stable across cohorts. If you change it, recalculate prior cohorts where possible or indicate where the old series ends.",
      ],
    },
    {
      id: "investigate-quiet-accounts-with-permission-and-context",
      title: "Ask about the last pay run",
      summary:
        "“Did you have a September run? What did you use to finish it?” lets the customer explain an error, a quiet month, or a switch. Check whether a colleague already did the job before reaching out.",
      paragraphs: [
        "Before contacting anyone, inspect the basic operational evidence you are entitled to use. Did the next cycle occur? Did the account try to export and encounter an error? Is a colleague using the same employer workspace? Has the company merged two accounts? An apparent departure can be a measurement problem, a seasonal pause, or a genuine switch. Your first message should leave room for any of those explanations instead of assuming that a customer needs to be won back.",
        "Invite the customer to describe their last pay run. “I’m trying to understand how the September export went. Did you have a run that month, and what did you use to finish it?” gives them an easy way to say there was no job. If the product failed, ask what happened immediately before they switched to another method and what they needed at the deadline. Offer practical help when appropriate. Respect their contact preferences and give them an easy way to end the exchange.",
        "Group the answers by mechanism. A missing export format calls for a product decision. A customer who left after switching accountants might return if you can support that accountant’s workflow. A temporary business closure gives you little reason to rebuild the interface. Keep the number of replies alongside each explanation. Two detailed interviews may uncover a real defect without establishing how common the defect is among everyone who did not reply.",
      ],
    },
    {
      id: "choose-an-intervention-that-fits-the-reason",
      title: "Match the fix to the reason",
      summary:
        "An accountant who needs a different file won’t be helped by a discount. Offer a corrected example they can validate, agree on the next pay date, and check whether they use the export then.",
      paragraphs: [
        "Give each intervention a testable prediction. Suppose four employers needed a particular export format and two agreed to try it at the next run. Define success as a validated export for a real cycle with the customer’s agreement, record the date, and state how you will verify it. Count how many were offered the fix and how many had an eligible run. A reply thanking support is valuable customer service feedback. It tells you something different from successful use on the next payroll date.",
        "Keep a group of customers who naturally continued using the product in your research plan. Ask what made staying easy and what almost broke the routine. Returning employers might rely on a saved template you were about to remove, or on an accountant who checks the file every month. Learning what keeps the job dependable helps you avoid trading away existing value while working on the reasons other customers left.",
      ],
    },
    {
      id: "turn-the-review-into-a-release-decision",
      title: "Choose one change for the next cycle",
      summary:
        "Report who was eligible, who returned, and what the missing employers told you. Give one fix an owner and a verification date. Revisit the original cohort when those customers have had another payday.",
      paragraphs: [
        "Prepare a short monthly note with cohort dates, sizes, definitions, eligible windows, known data gaps, and the most important observed obstacle. Include a comparison that makes sense for your product. A cohort recruited through an accountant may receive setup assistance that a self-service cohort never sees. Describe that difference before attributing a higher return rate to your latest feature. Especially with small groups, the composition of the cohort can explain much of the apparent change.",
        "Choose the smallest improvement you can carry through a full work cycle. That might be a better error message that preserves the payroll draft, a corrected export, or a clearer handoff to an accountant. Name the person responsible for verifying the next live result and when they can check it. Keep the original definition and table so a future review can compare the actual outcome with the prediction. If the numbers improve but the reported failure persists, investigate both observations before declaring the issue resolved.",
        "Share one sentence with the team that distinguishes a fact from the next question. For example, eight of twelve eligible employers returned for a second export, two described a file-format problem, and you will test a corrected file in their next cycle. That is enough to choose a concrete piece of work. It also leaves space to learn why the remaining employers behaved differently when their next opportunity arrives.",
      ],
    },
  ],
  faqs: [
    {
      question: "What is the difference between activation and retention?",
      answer:
        "Activation marks the first meaningful result a customer achieves. Retention asks whether they return to achieve a relevant result again. Keep both measures visible so a product with very few successful first runs cannot look healthy solely because its small group of experts stays.",
    },
    {
      question: "How should I measure retention for a seasonal product?",
      answer:
        "Identify the next real opportunity for the job, such as the next event or filing cycle. Keep accounts pending until they have had that opportunity. Supplement observed repeat usage with interviews if the next eligible occasion occurs infrequently.",
    },
    {
      question: "Is a canceled subscription always churn?",
      answer:
        "Cancellation is a billing event. Decide whether your report tracks paid customers, revenue, or repeated product use, and specify when the loss takes effect. A customer can cancel renewal and still use the remaining paid period, or remain subscribed while doing no work.",
    },
    {
      question: "What if a customer leaves and later comes back?",
      answer:
        "Record the later return. Whether it counts in a particular retention cell depends on your stated return condition. Keep reactivation visible as its own observation when a missed cycle matters to your business, and avoid rewriting prior months to imply uninterrupted use.",
    },
  ],
  sources: [
    {
      title: "Google Analytics · Cohort exploration",
      url: "https://support.google.com/analytics/answer/9670133",
      supports: "How inclusion and return criteria define a cohort report.",
    },
    {
      title: "GOV.UK Service Manual · In-depth interviews",
      url: "https://www.gov.uk/service-manual/user-research/using-in-depth-interviews",
      supports:
        "Preparing discussion guides and eliciting accounts of real experiences.",
    },
  ],
  editionDate: "2026-12-10",
  updatedAt: "2026-12-11",
  relatedSlugs: ["user-onboarding-first-value", "launch-analytics-plan"],
  cover: "/guides/customer-retention-cohort-analysis.webp",
} satisfies GuideContent
