import type { GuideContent } from "../types"

export default {
  slug: "startup-landing-page",
  eyebrow: "Landing pages",
  title: "How to write a startup landing page that earns the next click",
  metaDescription:
    "Build a launch landing page around one search intent, a worked example, and a clear next step. Test whether a first-time visitor understands the offer.",
  lede: "A caterer clicks “buffet calculator” with forty guests to feed. Can they find out how much food to buy before you ask for their phone number?",
  example: {
    title: "A first screen for a buffet calculator",
    rows: [
      {
        label: "Headline",
        text: "Calculate buffet quantities for your guest list.",
      },
      {
        label: "Example",
        text: "Show a shopping list for 40 guests, two mains, and three sides.",
      },
      {
        label: "Button",
        text: "Calculate portions.",
      },
    ],
  },
  directAnswer:
    "Try the button yourself from a signed-out phone. If it opens a sales calendar, the page promises an experience the visitor can’t get there.",
  sections: [
    {
      id: "write-down-what-brought-the-visitor-here",
      title: "Start one click earlier",
      summary:
        "Read the search query, directory listing, or email that sent the visitor. “How much food for forty guests?” and “What’s my food cost per head?” need different inputs. Pick the question this page can actually answer.",
      paragraphs: [
        "Collect the exact words people use when describing the need. Look at support emails, sales inquiries, or notes from recent interviews you have permission to use. Group phrases by the task a person is trying to complete. “Food cost per head” and “quantities for a buffet” may appear in the same conversation and still require different calculations. Pick one promise for this page. Give the other question a short answer or a useful link when you have something appropriate to publish.",
        "Write the preceding message alongside the proposed headline. If the directory listing promises a free quantity calculator and the page opens with a request to book a consultation, explain the difference or change the destination. A visitor who takes a wrong turn is unlikely to volunteer why. Checking the promise across the whole path can save hours spent polishing a button on the wrong page.",
      ],
    },
    {
      id: "build-the-first-screen-around-a-verifiable-result",
      title: "Put the result within reach",
      summary:
        "Show a legible output beside the first action. A sample shopping list lets a caterer judge the result while they still have their own event in mind. Use the button label to tell them whether they’ll calculate, preview, or book.",
      paragraphs: [
        "Give the hero something that proves the claim. A screenshot showing an event for forty guests, a list of dishes, and a printable shopping list reveals more than a laptop photograph. Make the important numbers legible on a phone. If the interface has a long sidebar, crop to the part that answers the question and include a larger example further down. Use invented guest and venue details in the image. A real client should recognize their business on your landing page only when you have agreed to feature them.",
        "Read the first screen aloud without the product name. Would the description fit a calendar tool, a spreadsheet, and a marketplace equally well? Replace one broad adjective with an input or output. “Flexible event management” could mean almost anything. A buyer who learns they can alter the guest count after choosing the menu can immediately imagine where the feature fits into a difficult afternoon.",
      ],
    },
    {
      id: "answer-the-questions-that-delay-a-decision",
      title: "Answer the question holding up the sale",
      summary:
        "Ask a buyer what they would check next. Can they change the buffer, use their own recipes, or print a kitchen copy without prices? Put a real sample or a precise limit beside each important claim.",
      paragraphs: [
        "Place proof beside the claim it supports. If you say the plan can be edited, show the quantity before and after a guest count change. If customers can export a shopping list, let visitors open a sample. Describe the assumptions behind any numerical savings claim and whose experience it represents. Until you have permission and evidence for customer results, use a reproducible demonstration. The ability to check an output is a substantial form of proof for a young product with few public reviews.",
        "Some visitors need to disqualify themselves. Say whether the tool handles multiple units, works offline in a venue kitchen, or supports the dietary workflow your audience asks about. A clear limit can save someone from putting a real event into the wrong system. It also helps your support team distinguish demand for a missing capability from confusion about a feature that already exists.",
      ],
    },
    {
      id: "design-the-next-step-and-its-return-path",
      title: "Protect the work they just did",
      summary:
        "Enter two dishes, follow the signup prompt, and come back. Are the dishes still there? Test the verification link on another device. Explain when an account is required before a visitor spends ten minutes typing a menu.",
      paragraphs: [
        "Keep the information you request proportionate to the task. A guest-count calculator might need a number of meals and a menu type. A company phone number can wait until somebody asks for a consultation. Put units next to inputs and provide a realistic example wherever an ambiguous number could produce a misleading answer. Give errors a remedy. If a recipe needs at least one portion, explain which entry is missing and preserve the dishes the visitor already added.",
        "Check the page with a keyboard, increased text size, and a phone held in one hand. Follow headings in order and see if their wording alone describes the journey. W3C’s guidance on headings is a good reference for building that structure. Test whether a sticky header covers the result after a jump link, whether focus is visible on the primary action, and whether visitors can still read the sample when images load slowly. Those checks concern a specific task a buyer is trying to finish.",
      ],
    },
    {
      id: "help-searchers-recognize-the-right-page",
      title: "Give searchers a recognizable title",
      summary:
        "Name the task in the page title and main heading. Link to the calculator from a relevant menu-planning guide. Create a second landing page when its audience needs genuinely different calculations or examples.",
      paragraphs: [
        "Write a distinct page title that names the subject clearly in a browser tab or search result. Use an equally descriptive main heading on the page. A snippet candidate can explain which inputs the tool accepts and what output the visitor gets. Google may generate a different title link or excerpt. Invest the same care in the visible explanation as in the metadata. Read both next to a few genuinely different pages on your site to check that they distinguish the tasks.",
        "A founder often has enough material for one excellent page and too little for twenty location or industry variants. Consider whether each proposed page would need a different example, method, constraint, or result. An outdoor wedding menu and a school meal program might justify separate resources if you can explain the differences responsibly. Swapping the name of a city while keeping the same calculator and advice gives the reader little new information. Put that effort into a sample plan that somebody can actually use.",
        "Link to the landing page from places where the task comes up naturally. A guide about adjusting guest counts could link directly to the calculator. The calculator could link back to the explanation of how the buffer works. Use link text that tells readers what they will find. Check those paths on the live public version after changing a slug or replacing a trial with a demo. A private preview may conceal a broken public permission or an extra redirect.",
      ],
    },
    {
      id: "test-understanding-before-optimizing-conversion",
      title: "Watch someone choose",
      summary:
        "Hand the page to someone planning an event. Ask them to work out portions for a specific menu, then stay quiet. The first place they hesitate tells you which promise needs evidence and which field needs a better explanation.",
      paragraphs: [
        "Ask someone who plans real events to look at the page without a tour. Give them a situation, such as planning a buffet for forty guests with two mains. Then ask them to decide whether this product can help and to find out what happens next. Record the first piece of evidence they seek. If they skip the headline and go straight to the sample, try moving the example higher. If they ask whether the offer is free, sharpen the explanation next to the first action.",
        "With low traffic, keep a dated record of one significant change and the question behind it. Suppose eight visitors start the calculator and three see a result. Inspect the path before declaring the headline weak. A mobile keyboard could obscure the last required input. Someone might be browsing an example without a real guest count. Check voluntary feedback and observe a session with permission. Improving one failed journey gives you a stronger reason for a change than a percentage based on a handful of visits.",
        "For a final handoff, capture the URL, headline, offer, first action, destination, and event that indicates the visitor got what they came for. Ask someone outside the launch team to start with the directory link and complete the task. If they can explain the promise, see the limits, and use the result, you have a page ready for real search and referral traffic.",
      ],
    },
  ],
  faqs: [
    {
      question: "How long should a startup landing page be?",
      answer:
        "Use the space needed to explain the offer and settle the buyer’s biggest uncertainties. A free calculator may need one example and a short explanation. An operational tool that requires data migration may need a sample import, supported formats, costs, and a plan for leaving.",
    },
    {
      question: "Should I use a waitlist or a sign-up button?",
      answer:
        "Use the action you can fulfill now. For a waitlist, say when you invite people and what joining means. If a visitor can use the product immediately, offer that path directly and let them see the requirements before they invest time entering data.",
    },
    {
      question: "Can I write a landing page before I have testimonials?",
      answer:
        "Yes. Show a worked example with realistic inputs, an unedited sample output, and a clearly stated limitation. Give the visitor evidence they can inspect independently. Add a customer quote later when you have permission and it supplies context the demonstration cannot provide.",
    },
    {
      question: "Which landing page should a launch announcement link to?",
      answer:
        "Choose the page that fulfills the specific promise in the announcement. A post offering a printable catering plan should land on the example or calculator. A note inviting a kitchen team to a guided trial can reasonably land on a scheduling page.",
    },
  ],
  sources: [
    {
      title: "W3C WAI · Headings",
      url: "https://www.w3.org/WAI/tutorials/page-structure/headings/",
      supports:
        "Structuring headings so readers can navigate a page by subject.",
    },
    {
      title: "Google Search Central · Title links",
      url: "https://developers.google.com/search/docs/appearance/title-link",
      supports:
        "How descriptive page titles and visible headings inform search title links.",
    },
  ],
  editionDate: "2026-03-09",
  updatedAt: "2026-12-11",
  relatedSlugs: ["customer-discovery-interviews", "product-demo-video"],
  cover: "/guides/startup-landing-page.webp",
} satisfies GuideContent
