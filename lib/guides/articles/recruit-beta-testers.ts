import type { GuideContent } from "../types"

export default {
  slug: "recruit-beta-testers",
  eyebrow: "Beta testing",
  title: "How to recruit beta testers who will use your product twice",
  metaDescription:
    "Find beta testers with an upcoming real task, screen for the right setup, and run a second-use test before you widen access.",
  lede: "Six shops volunteer to test your importer. Then delivery day arrives. Who has a real supplier file, half an hour, and a reason to use your tool a second time?",
  example: {
    title: "A beta invitation a shop can answer",
    rows: [
      {
        label: "The job",
        text: "“Do you have a supplier price list to import this week?”",
      },
      {
        label: "The ask",
        text: "“Could we spend half an hour trying a copy together?”",
      },
      {
        label: "What they get",
        text: "“You’ll see a preview before anything changes in your store.”",
      },
    ],
  },
  directAnswer:
    "Send this only once your product can deliver that preview. A specific invitation helps the right person say yes and everyone else decline quickly.",
  sections: [
    {
      id: "give-the-beta-a-question-and-an-end-date",
      title: "Give the beta a finish line",
      summary:
        "Pick one job and write down how a tester will recognize success. For a shop importing a delivery, that might be a preview whose quantities and unit prices match the supplier sheet. Agree how long the test runs and who can help.",
      paragraphs: [
        "Write a short agreement in ordinary language before asking anyone to join. Describe the job you want to observe, what the tester will need, how long you think it will take, and what happens to the files afterwards. Explain how they can reach you and how they can leave. If you can only help three shops during delivery hours, open three places. A long waitlist can be useful for subsequent rounds, but it gives you little evidence until someone actually puts the tool into a working routine.",
      ],
    },
    {
      id: "recruit-where-the-job-is-already-happening",
      title: "Look where people do the job",
      summary:
        "Find a retailer asking about mismatched supplier files, or ask a consultant to pass your invitation to one shop. Check community rules before posting. Keep a consultant testing on behalf of stores in a separate group from first-time shop owners.",
      paragraphs: [
        "Try the invitation on someone who has just unloaded a delivery. Ask them to tell you what they would need to bring, how long you would stay, and whether their store would change. If they expect to hand over a live account, make the preview clearer before those invitations go out.",
        "Ask a referrer to introduce one person who fits the circumstances. A consultant who serves twenty stores may volunteer to test on their behalf. Welcome their knowledge and record them as a separate type of participant. Watching a specialist process many files can reveal shortcuts. It cannot tell you whether a shop owner can find those shortcuts on the first attempt.",
      ],
    },
    {
      id: "screen-for-a-use-case-you-can-support",
      title: "Check the input before booking time",
      summary:
        "Ask for the next delivery date and the file format. If the shop buys in three currencies and you support one, say so before the session. A redacted sample can preserve the odd column headings without exposing supplier prices.",
      paragraphs: [
        "Keep the initial form short enough to complete during a working day. Ask when the person next expects to run the task, what they use now, and which of the supported file types they can bring. A broad question about company size may add little. A single question about who is allowed to export the supplier file may save both parties a wasted session. Offer a way to describe an unusual setup in their own terms. You may discover a missing import format before the session starts.",
        "Create three lists. Invite people whose current task and setup match the test. Set aside people who fit but need a different date. Explain promptly when the product cannot handle a requested workflow. If your converter expects prices in one currency, a retailer that buys in three currencies deserves a clear answer. Asking them to strip out half their catalog would turn an unsupported case into an apparently successful test. Keep that limitation visible when you summarize the results.",
        "A beta that needs authentic files does not necessarily need the original records. Ask whether a small sample with invented names and prices preserves the structure that matters. Tell testers how to remove anything unrelated, give them a sample if preparation is difficult, and agree when you will delete what they provide. Make the fallback explicit. A session using only your sample can teach you about the interface, even if it leaves the question of real-world compatibility open.",
      ],
    },
    {
      id: "observe-the-first-run-before-offering-a-tour",
      title: "Watch one import without a tour",
      summary:
        "Let the owner check the output. A pack of six at twelve dollars becoming twelve dollars per item is a bug you can reproduce. Note any hint you gave before calling an import an independent success.",
      paragraphs: [
        "Give ordinary mistakes room to surface, while stopping the test before a participant can risk live data or lose work. If the shop expects a price per pack and the preview reports a price per unit, ask them to show how they would check the result. Record the example values and the expected outcome using the agreed sample. “Importer confusing” is a difficult bug report to act on. “Pack of six at twelve dollars became twelve dollars per item” lets the team reproduce the mismatch and verify the correction.",
        "End by asking the tester to put the result where they would normally use it. That final action can expose a missing step. A perfectly converted file may still be useless if the owner has to send it to an accountant who requires a different column order. Ask which part they would do again without you and whether the next eligible job is already on their calendar.",
        "After the session, send the tester a little receipt for the issue. Include the invented sample row, what the preview showed, and what they expected. Ask them to correct that description before you ship a conversion rule that could affect every item from the supplier.",
      ],
    },
    {
      id: "send-a-second-invitation-at-the-natural-interval",
      title: "Return on the next delivery day",
      summary:
        "Ask when another supplier file will arrive and offer one reminder then. Keep counts for invitations, attempts, unassisted completions, and repeat imports. Two shops returning means more when you know how many had another delivery.",
      paragraphs: [
        "Track invited, accepted, attempted, completed independently, and repeated. Write down the actual counts and retain the reasons someone left. Consider a round with six invitations. Four shops accept, three bring a file, two finish, and one returns with another file. One repeat among six invitations describes the reach of your recruitment effort. One repeat among two completers describes a different part of the journey. With such small numbers the stories behind the drop-offs are more actionable than a rounded percentage.",
        "Offer compensation for the agreed time when it makes sense for your audience. Pay it on the same terms whether the product works, the tester dislikes it, or you discover their setup is unsupported. Leave any request for a public quote until after the test. Ask permission for the exact words and the name you intend to publish. Someone who agreed to help with a private beta may be unable to endorse a vendor on behalf of their business.",
      ],
    },
    {
      id: "decide-who-gets-the-next-invitation",
      title: "Choose the next group",
      summary:
        "Fix errors that silently change quantities before inviting more shops. Expand one condition at a time, such as a new supplier format. Tell departing testers when their workspace closes and how to retrieve anything they need.",
      paragraphs: [
        "After each round, separate failures by consequence. A confusing button may slow down every tester and still leave the result intact. A silent unit conversion mistake may affect just one participant and make a wider release unacceptable. Give each significant failure an owner, a way to reproduce it, and a check a new participant can run without an explanation. Invite the next small group only when you can support them through the known rough edges and tell them plainly which cases are still excluded.",
        "Write a closing note even if you postpone launch. Thank the participant, summarize the specific change their session informed, and tell them how long their workspace will stay available. Include instructions to download anything they need before access changes. If a paid plan follows the beta, give them the terms and a genuine choice before billing begins. This is often the first chance a new customer has to see whether your company handles a small promise reliably.",
        "Compile one page for the launch decision. Which types of shops completed an import unaided? Which file structures are still risky? What did participants do on the next delivery? What support load did you actually observe? A decision to open access just to single-currency shops using two known supplier formats is a concrete outcome. You now have a launch audience, a list of honest limitations, and people who know what to expect.",
      ],
    },
  ],
  faqs: [
    {
      question: "Do I need a waitlist to find beta testers?",
      answer:
        "A short list of people with an upcoming task is enough for a first round. A larger waitlist helps when you need to recruit particular setups over time. Give everyone who signs up a clear explanation of how invitations work and when they can expect to hear from you.",
    },
    {
      question: "Should beta testers get free access for life?",
      answer:
        "Choose a benefit you can afford to honor after the product changes. A defined free period or a credit for the time spent testing is easier to explain and track. Put the terms in the invitation and repeat them before the beta ends.",
    },
    {
      question: "What should a beta feedback form ask?",
      answer:
        "Ask what the tester tried to do, what input they used, what they expected, and what actually happened. Provide a private way to share a redacted example. Include a question about what they did next so you can distinguish a minor annoyance from a blocked job.",
    },
    {
      question: "When should I expand beyond the first beta group?",
      answer:
        "Expand when people in the supported audience can complete the core job and you have capacity to help the next group. Introduce one new condition at a time, such as a different supplier format. That makes the source of a new problem easier to identify.",
    },
  ],
  sources: [
    {
      title: "GOV.UK Service Manual · Finding research participants",
      url: "https://www.gov.uk/service-manual/user-research/find-user-research-participants",
      supports:
        "Selecting and recruiting participants who match the research question.",
    },
    {
      title: "GOV.UK Service Manual · Moderated usability testing",
      url: "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing",
      supports: "Observing participants as they attempt realistic tasks.",
    },
  ],
  editionDate: "2026-02-17",
  updatedAt: "2026-12-11",
  relatedSlugs: [
    "customer-discovery-interviews",
    "user-onboarding-first-value",
  ],
  cover: "/guides/recruit-beta-testers.webp",
} satisfies GuideContent
