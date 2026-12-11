import type { GuideContent } from "../types"

export default {
  slug: "saas-pricing-first-plan",
  eyebrow: "SaaS pricing",
  title: "How to price your first SaaS plan and test a paid pilot",
  metaDescription:
    "Choose a billing unit, work through sample invoices and delivery costs, and test a first SaaS price with real buyers before building more tiers.",
  lede: "Your scheduling tool saves an agency’s Friday afternoon. The owner is ready to buy. Then they ask, “Do I pay for every freelance interpreter who opens their rota?”",
  example: {
    title: "What an $80 pilot actually leaves you",
    rows: [
      {
        label: "Monthly fee",
        text: "$80 collected for one agency.",
      },
      {
        label: "Monthly delivery",
        text: "$12 in delivery costs plus $15 for half an hour of support leaves $53.",
      },
      {
        label: "First-month setup",
        text: "Three hours at $30 an hour costs $90. The first month is $37 short before fixed costs.",
      },
    ],
  },
  directAnswer:
    "Use your own costs and time in this example. Changing the setup scope may do more for the pilot than changing the monthly price.",
  sections: [
    {
      id: "identify-what-a-customer-is-actually-buying",
      title: "Find the person who pays",
      summary:
        "Follow the last scheduling mistake. Who lost time, who fixed it, and who can approve software? An interpreter may love a clearer rota while the agency owner holds the budget.",
      paragraphs: [
        "Separate the user, the person responsible for the outcome, and the person who pays the bill. A freelance interpreter may love getting an accurate calendar and have no budget to buy software for the agency. An owner may happily pay for fewer scheduling mistakes but refuse any tool that charges contractors just to check an assignment. Sketch how the service would appear on an invoice and who would have to explain it. Pricing work often reveals a constraint that a feature interview missed.",
        "Collect the current alternatives in the same units buyers use. Include spreadsheets, a coordinator’s time, a feature in another subscription, and the option of doing nothing this month. A competitor’s enterprise plan may list features you cannot deliver and include support your buyer does not need. Record what would make a switch worthwhile on the next scheduling cycle. That gives a pilot customer a basis for judging your first offer.",
      ],
    },
    {
      id: "choose-a-billing-unit-the-buyer-can-predict",
      title: "Price the same agency three ways",
      summary:
        "Draft one flat invoice, one per coordinator, and one per confirmed assignment. Ask the owner to price a busy month. Watch for awkward incentives, such as a charge that discourages contractors from checking the schedule.",
      paragraphs: [
        "Look at the behavior each unit encourages. Charging for every interpreter who opens a schedule may discourage the very participation that keeps calendars current. Charging for coordinators may work when editors are stable and viewers change frequently. Charging per confirmed assignment can connect the bill to work delivered, yet cancellations and rebookings create questions. Does moving a booking by one hour count twice? What happens to an assignment canceled by the client? Write those answers beside the mock invoice and put them in front of the person who checks supplier bills.",
        "For a first test, favor a model you can administer reliably with the tools you already have. Stripe’s recurring pricing documentation describes flat-rate, per-seat, and usage-based patterns. Implementing a pattern is separate from deciding which one buyers understand. A manual monthly invoice for a narrowly defined paid pilot can teach you whether the unit fits before you invest in automated metering, customer usage alerts, and reconciliation.",
      ],
    },
    {
      id: "work-out-whether-the-offer-is-deliverable",
      title: "Check the expensive month",
      summary:
        "Work through one normal month, one heavy user, and the first month of setup. Give weekend support and manual imports a cost. If a customer can cost more to serve than their fee, decide what happens before they sign.",
      paragraphs: [
        "Consider an illustrative pilot priced at eighty dollars per month. Suppose delivery and processing total twelve dollars per month, and regular support takes half an hour valued internally at thirty dollars per hour. That leaves fifty-three dollars before fixed costs, taxes, and initial setup. If setup takes three hours at the same internal rate, the first month does not recover its ninety-dollar setup effort. A smaller scope, a separate setup charge, or a longer pilot might make delivery practical. These numbers are a way to inspect your assumptions. They are not suggested market prices.",
        "Run the same exercise for a customer who uses the product heavily but still pays the base fee. If one large import or a weekend of reminders costs more than your fee, define how you will handle that case before accepting it. A stated volume allowance, a notification before a limit, or a conversation about a larger deployment can all be reasonable. An unexplained bill or a critical schedule suddenly disappearing during a busy week will be hard to repair.",
      ],
    },
    {
      id: "write-the-offer-as-a-buyer-would-repeat-it",
      title: "Hand the page to a buyer",
      summary:
        "Can they tell you what two coordinators and twenty contractors will cost? Ask what they expect after adding a coordinator mid-month. Put the answer by the price and explain what they can export if they cancel.",
      paragraphs: [
        "Draft one plan with a price, currency, billing period, included unit, and meaningful limit. Add the people who can participate, the help included, what the customer needs to provide, and when charging begins. Read it to someone unfamiliar with your product. Ask them to price an agency with two schedulers and twenty contractors. Then ask what they expect the bill to be after hiring a third scheduler halfway through a period. Any uncertainty in their answer is a candidate for a worked example or a simpler policy.",
        "Describe what happens on cancellation in equally plain language. Will future charges stop at once or after a committed pilot? Can the agency download schedules it has already created? What happens to invitations already sent? Be precise about the terms you can actually fulfill. A buyer who needs to brief a director should be able to forward the page without composing a second email to explain the exceptions.",
        "Leave room for a request you cannot accept. If the first customer asks for unlimited custom integrations in return for a reference, write down the delivery work and how it changes your ability to serve the next customer. An individually negotiated pilot can be valuable. Label any special terms and their end point so they do not quietly become the standard plan. Ask for permission separately before using the customer’s name on your site.",
      ],
    },
    {
      id: "run-a-small-paid-pilot-and-record-decisions",
      title: "Offer a real start date",
      summary:
        "Give a buyer a four-week pilot with a price, a result, and a start date. Record the actual obstacle. A missing accounting export, an absent budget owner, and a fee outside budget call for three different responses.",
      paragraphs: [
        "Recruit a few buyers who have the same use case and purchasing authority. Give them a real offer with a defined service period and an achievable outcome. Show a sample invoice and offer to walk through one of their recent scheduling cycles. A question such as “Would your agency pay for fewer mistakes?” invites politeness. An invitation to start a four-week scheduling pilot on an agreed date requires the buyer to consider their staff, budget, and calendar.",
        "Keep a decision log. For each conversation record what the buyer understood, the alternative they compared, who else needed to approve it, and the next action they actually took. Separate a decline because the fee was too high from a refusal to buy before a required export exists. A finance team asking for an invoice reference is different from a user who cannot find anyone responsible for purchasing. Collapsing these into one category can lead you to cut the price without removing the obstacle.",
        "Change one important part of the offer between rounds when feasible. If you lower the price, expand the included volume, and add free setup all at once, you cannot tell which concession mattered. At small scale you are looking for explanations and repeatable decisions rather than a statistically reliable conversion estimate. Keep promises made to earlier customers and tell them directly if a future change affects their bills.",
      ],
    },
    {
      id: "decide-when-a-second-plan-earns-its-place",
      title: "Wait for a reason to add a tier",
      summary:
        "A second branch with separate permissions and consolidated billing gives you a clear upgrade case. Review one complete billing cycle before building the plan. Ask a customer to explain a line on their own invoice.",
      paragraphs: [
        "After a complete billing cycle, reconcile expected and actual invoices, support time, usage, and renewal decisions. Ask a customer to explain one line of their bill. If they cannot, inspect your invoice wording and the product’s own usage display. A plan can be profitable on a worksheet and still cost hours each month in billing questions. Conversely, a customer who renews with very little usage may value a specific occasional task. Find out when that task occurs before changing what you include.",
        "Publish a short example next to the price and assign someone to keep it accurate as the product changes. Keep a dated private record of the old offer, which buyers accepted it, and what was promised at renewal. That record makes later pricing decisions far easier than searching old calls for an offhand commitment made during launch week.",
      ],
    },
  ],
  faqs: [
    {
      question: "How do I price SaaS before I have customers?",
      answer:
        "Start with one narrowly scoped offer, a cost estimate, and a real buying conversation. Ask the buyer to walk through a sample invoice using their own expected usage. A paid pilot gives both parties a bounded way to learn whether the result is worth renewing.",
    },
    {
      question: "Should my first plan be free?",
      answer:
        "Free access can help buyers evaluate a self-service product whose ongoing delivery cost is manageable. If each trial requires hours of setup or expensive processing, consider a working sample, a limited trial, or a paid pilot. Explain what changes when the evaluation ends.",
    },
    {
      question: "How can I test a price with little traffic?",
      answer:
        "Discuss the same offer with several comparable buyers and log their decisions and objections. Revisit one uncertain assumption in the next round. Low visitor counts make small differences between pricing-page variants hard to interpret, while a purchasing conversation can uncover a concrete approval obstacle.",
    },
    {
      question: "When should I offer annual billing?",
      answer:
        "First learn how customers use, pay for, and renew the service over a period you can support. An annual commitment creates a longer delivery obligation. Show the total charge, the covered period, and the renewal terms clearly when you introduce it.",
    },
  ],
  sources: [
    {
      title: "Stripe · Recurring pricing models",
      url: "https://docs.stripe.com/products-prices/pricing-models",
      supports:
        "How recurring flat-rate, per-seat, and usage-based pricing models differ.",
    },
    {
      title: "Stripe · Usage-based billing",
      url: "https://docs.stripe.com/billing/subscriptions/usage-based",
      supports:
        "How usage-based billing connects charges to recorded consumption.",
    },
  ],
  editionDate: "2026-04-22",
  updatedAt: "2026-12-11",
  relatedSlugs: [
    "customer-discovery-interviews",
    "customer-retention-cohort-analysis",
  ],
  cover: "/guides/saas-pricing-first-plan.webp",
} satisfies GuideContent
