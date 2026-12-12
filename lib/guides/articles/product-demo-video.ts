import type { GuideContent } from "../types"

export default {
  slug: "product-demo-video",
  eyebrow: "Product demos",
  title: "How to make a product demo video buyers can evaluate",
  metaDescription:
    "Storyboard, record, caption, and test a product walkthrough using a realistic example. Show the decision a buyer needs to see before trying the product.",
  lede: "The invoice says $120. The statement says $102. A buyer wants to see what happens to that $18 difference. Start the recording there, while they still care about the answer.",
  example: {
    title: "A three-shot demo script",
    rows: [
      {
        label: "Open on the result",
        text: "“Two invoices matched. This one is $18 short.”",
      },
      {
        label: "Show the decision",
        text: "Open the invoice and statement side by side. Show who flags the difference.",
      },
      {
        label: "Leave evidence",
        text: "Export the report with the discrepancy visible and let the viewer inspect it.",
      },
    ],
  },
  directAnswer:
    "Film the point where a human makes a choice. Watching a cursor move through five menus won’t tell a buyer whether they can trust the output.",
  sections: [
    {
      id: "choose-the-question-the-demo-must-settle",
      title: "Pick the buying question",
      summary:
        "Ask what a viewer needs to decide when the clip ends. A buyer evaluating an export needs to see a report. An operator running tomorrow’s reconciliation needs setup instructions. Give each a recording paced for their job.",
      paragraphs: [
        "Choose the kind of demo that fits the decision. A short landing-page clip can show that the tool handles a discrepancy. A longer guided walkthrough can teach an operator how to resolve it. A live sales demo might need to accommodate a buyer’s own approval rules. Make one recording for one of these jobs. If you have only a morning, build the short proof that a visitor can evaluate independently and collect the questions that merit a longer tutorial later.",
        "Pick the destination before you start. A person watching in a directory card might be on a phone with sound muted. Someone watching in a help center can pause, follow along, and open a sample file. Decide what the viewer should be able to do immediately afterwards and what link or file they will need. That decision determines the frame size, the amount of narration, and how much setup belongs in the finished piece.",
      ],
    },
    {
      id: "prepare-a-small-dataset-with-one-interesting-exception",
      title: "Invent one good exception",
      summary:
        "Prepare three fictional invoices and one discrepancy someone can check in their head. Keep a clean copy for retakes. Inspect file pickers and recent downloads for customer information before recording.",
      paragraphs: [
        "Design the exception to reflect what the product really handles. If the software flags a difference but needs a person to choose a correction, show that decision. A cursor jumping from red to green can create the false impression that the tool automatically validates a supplier’s account. Explain what was detected, what evidence the reviewer can inspect, and which choice the human makes. The moment of judgment is often the very thing the prospective buyer came to see.",
        "Check the entire visible desktop before recording. Switch to an account dedicated to demonstrations, disable message previews, and inspect file pickers, bookmarks, recent downloads, and profile menus. Use fictional entries everywhere the conversation might lead you to click. A realistic example does not require borrowing a customer’s ledger. Keep the original sample in a dated folder with the product version and the permissions the demo account needs.",
      ],
    },
    {
      id: "draft-a-script-in-beats-you-can-test",
      title: "Write what each shot proves",
      summary:
        "For each scene, write one thing the viewer sees and one thing they learn. Say why the reviewer checks the date. Cut the sentence that merely narrates a click.",
      paragraphs: [
        "An example opening might be “Here is the reconciliation report for Friday. Two invoices match the statement. One is eighteen dollars short. I’ll show how the reviewer investigates it before exporting the report.” That establishes the input, the result, and the point of tension. It gives you permission to skip the account creation screen and a detailed navigation tour. Save installation steps for an onboarding guide unless the buyer’s main question concerns installation itself.",
        "Read the script out loud while doing the actions at normal speed. Note where the screen changes before you finish a sentence and where a long-running import leaves you with nothing useful to say. If you cut a wait, make the edit clear or disclose that processing time was shortened. Avoid implying that a large real import completes instantly because the prepared file contains only three rows. A concise demonstration can still be honest about work that happens between the interesting moments.",
      ],
    },
    {
      id: "record-the-parts-a-buyer-needs-to-see",
      title: "Watch the smallest playback",
      summary:
        "Play a test clip at the size of the directory card. Can you read both amounts? Crop the screen, slow down at the decision, and leave the final report visible long enough to check it.",
      paragraphs: [
        "Move the pointer to the relevant field, pause briefly, then act. Let the result settle before moving on. Fast circles around a number and repeated zoom effects compete with the evidence. If the application marks a discrepancy only with color, add a spoken or written description of the amount and its state. Explain the change in a way a person can follow without distinguishing red from green. Allow time to read the final report before the end screen arrives.",
        "Make short takes that follow the storyboard’s natural breaks. A clean recording of one decision is easier to replace after a redesign than a carefully timed four-minute monologue. Save the original narration separately when practical. Keep a note of where the sample comes from and which version you recorded. If a future release moves the approval action or changes whether an export includes unresolved items, you will know exactly which part of the demo needs another take.",
      ],
    },
    {
      id: "publish-captions-and-a-useful-text-alternative",
      title: "Try it with the sound off",
      summary:
        "Check captions for amounts, product names, and words such as “unmatched.” Put a text walkthrough and sample output next to the player so someone at work can judge the result silently.",
      paragraphs: [
        "Watch the recording muted. Are the input, disputed amount, reviewer action, and final state still understandable? Add accurate captions for speech and any sounds that carry meaning. Review automatic captions by hand, especially product names, amounts, units, and negative words. In this demo, changing “unmatched” to “matched” reverses the lesson. W3C’s guidance on accessible media explains how captions, descriptions, and transcripts serve different needs. Plan them during the script so the video and text tell the same story.",
        "A useful transcript includes the visual decisions a listener could otherwise miss. For example, say that the reviewer opens the statement row for 102 dollars beside the invoice for 120, marks it for follow-up, and exports a report that still lists the discrepancy. If the narration already conveys that information, the transcript can reuse it. Add a nearby link to an example report with invented data. Someone who cannot play video at work can still evaluate the output and forward it to their accountant.",
        "Check the published player on a keyboard and a phone. Verify that a viewer can start, pause, replay, enable captions, and reach the transcript. Keep the player from covering the next action or playing sound unexpectedly. Name the recording after the workflow it demonstrates. “Review an invoice mismatch before exporting” helps a buyer choose a relevant clip more readily than a row of videos all named “Product overview.”",
      ],
    },
    {
      id: "find-out-where-the-demonstration-stops-explaining",
      title: "Ask for a prediction",
      summary:
        "After one viewing, give a prospect a second discrepancy. Ask what the tool would do and what the reviewer must decide. If they think approval happens automatically, reshoot the decision rather than adding a longer introduction.",
      paragraphs: [
        "Ask a person who handles invoices to watch the published clip once. Afterwards, give them a different example, such as a statement with two identical amounts on different dates. Ask what they think the tool would do and what a reviewer would need to check. Their answer reveals which boundaries the demo communicated. If they assume approval is automatic, revisit the beat where the user makes a decision. A clear spoken phrase and a better view of the review control may solve the misunderstanding.",
        "Measure the next useful action available on the page. A viewer might download the sample report, try the same scenario with sample data, or ask about an unsupported accounting package. A high play count alone cannot tell you whether the demonstration settled the buying question. An early exit may mean the answer was clear immediately or the first screen was illegible. Combine viewing information with questions from actual prospects before deciding to shorten or re-record the entire video.",
        "Give the recording an owner and a review trigger. When exports, limits, pricing, or permissions change, check the published version against the product. Keep a replacement note for embedded copies in directory profiles, help pages, and sales emails. Preserve the link when possible so existing readers can still reach the current demonstration. A modest clip that stays accurate over several releases is more valuable than a polished launch film showing a workflow the buyer can no longer reproduce.",
      ],
    },
  ],
  faqs: [
    {
      question: "How long should a product demo video be?",
      answer:
        "Use the shortest recording that shows the buyer’s question, the relevant action, and a verifiable result. Try reading the storyboard aloud at normal speed. If it requires separate lessons on setup and advanced configuration, split those from the core buying demonstration.",
    },
    {
      question: "Should I show a perfect result or a failure?",
      answer:
        "Choose a representative task. A common exception can be more informative than an uninterrupted happy path, especially when buyers need to know where human review happens. Show the recovery or the limitation clearly enough for a viewer to judge its consequence.",
    },
    {
      question: "Is voice-over required?",
      answer:
        "No. A readable visual sequence with clear text can work well for a short silent demonstration. If you include narration, offer accurate captions and make meaningful visual changes understandable. A nearby text walkthrough helps readers who cannot use the player.",
    },
    {
      question: "Can the same video work for sales and onboarding?",
      answer:
        "Reuse individual scenes when they answer the same question. A buyer deciding whether the output is suitable needs proof early. A new operator learning to run the task needs prerequisites and recovery steps. Choose the sequence and ending to match the viewer.",
    },
  ],
  sources: [
    {
      title: "W3C WAI · Accessible audio and video",
      url: "https://www.w3.org/WAI/media/av/",
      supports:
        "Planning descriptions, captions, transcripts, and accessible playback.",
    },
    {
      title: "W3C WAI · Captions and subtitles",
      url: "https://www.w3.org/WAI/media/av/captions/",
      supports:
        "Captioning speech and audio information needed to understand a recording.",
    },
  ],
  editionDate: "2026-10-28",
  updatedAt: "2026-12-11",
  relatedSlugs: ["startup-landing-page", "user-onboarding-first-value"],
  cover: "/guides/product-demo-video.webp",
} satisfies GuideContent
