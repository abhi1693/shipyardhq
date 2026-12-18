import type { GuideContent } from "../types"

export default {
  slug: "customer-discovery-interviews",
  eyebrow: "Customer discovery",
  title: "Customer discovery interviews: what to ask before you build",
  metaDescription:
    "Plan founder-led interviews around a real purchase or workflow. Use a recruiting note, interview prompts, and an evidence sheet to choose your first product test.",
  lede: "A client approved the wrong PDF. Before you build a better comments tool, find out who picked the file, who signed it off, and where the decision got lost.",
  example: {
    title: "Three questions for the next interview",
    rows: [
      {
        label: "Start",
        text: "“Walk me through the last proof you sent to a client.”",
      },
      {
        label: "Follow the file",
        text: "“How did you know which version they approved?”",
      },
      {
        label: "Find the cost",
        text: "“What happened when the printer asked for the final file?”",
      },
    ],
  },
  directAnswer:
    "Let them finish the story before you show them anything. The moment they reach for an email, a receipt, or an old file is worth following.",
  sections: [
    {
      id: "choose-a-decision-the-interviews-can-change",
      title: "What would change your build plan?",
      summary:
        "Write down one decision you could make differently on Friday. If a designer’s client must sign off inside a procurement portal, an external approval link is a tough sell. Find that out before building it.",
      paragraphs: [
        "Draw the journey you think happens today on a single sheet. Include the moment someone asks for a review, the work that happens before an invitation goes out, the person who can approve it, and where the designer looks for evidence later. Put a question mark next to each step you have never seen. A product idea often starts in the middle of a much longer process. The person chasing an approval may have no authority to change how the file is delivered. Finding that out this week is worth more than filling every minute of an interview with feature questions.",
      ],
    },
    {
      id: "find-people-who-have-just-done-the-work",
      title: "Recruit someone with a recent job",
      summary:
        "Ask for twenty minutes with a designer who sent a proof this month. A recent restaurant menu or print job gives you something to discuss. Include someone whose approval went smoothly so you can see what already works.",
      paragraphs: [
        "Look for variation inside the audience you intend to serve. Talk to someone whose last approval went smoothly as well as someone who lost an afternoon. Try a designer with one repeat client and another working with a new purchasing department. Keep the invitation short. “I’m trying to understand how independent designers get a final proof signed off. Could you walk me through one recent job for twenty minutes? I can do Tuesday morning or Thursday afternoon.” Say how the notes will be used and whether you plan to record. Make it easy to decline. A friend introducing you to a colleague should pass along your invitation and let the colleague reply.",
        "If a participant brings up a second project, label it separately. A memorable disaster from last year and an ordinary approval from last Thursday can tell you different things about how often the problem occurs.",
      ],
    },
    {
      id: "run-the-conversation-from-an-actual-event",
      title: "Reconstruct the handoff",
      summary:
        "Follow one file from first draft to final approval. Who opened it, where did they reply, and how did the designer know the reply was final? When someone says “we usually chase them,” ask what happened on that particular job.",
      paragraphs: [
        "Try a timeline if the account gets fuzzy. Put the print deadline at one end and the file delivery at the other. Ask the designer to fill in just the messages they remember between them. Leave gaps on the page rather than guessing who replied when.",
        "Follow the objects through the story. A designer might mention a PDF, a text message, and a job folder. Ask how they knew which version each reply referred to. They can sketch the folder structure or describe the subject line without opening private material. If a participant offers to share a screen, let them choose what to show and give them time to close unrelated windows. You are looking for the point where information changes hands. “The printer called to ask which of the two files was final” is a much stronger clue than a general complaint about disorganized email.",
        "Save the last few minutes for a counterexample. Ask when the same task went unusually well and what was different. Perhaps this client always has one approver, while the painful job involved three people who could each change the copy. That detail changes the likely solution. A reminder might help a slow individual. It will do little when the team has never agreed who can sign off.",
      ],
    },
    {
      id: "keep-observation-separate-from-interpretation",
      title: "Keep the guess out of your notes",
      summary:
        "Write “searched four email threads” under observations. Put “needs approval history” under guesses. Before sketching a screen, check whether the designer was looking for the right file, the authorized approver, or simply a phone number.",
      paragraphs: [
        "Use a page with three columns headed “What happened,” “What I think it means,” and “What would check it.” In the first column, write that the designer searched four email threads before releasing the print file. In the second, write that they may need an approval history. In the third, ask whether the search was about version accuracy, authority to approve spending, or a missing phone number. Those explanations point to different features. Keeping them visible makes it harder to turn an interesting anecdote into a premature specification.",
        "Capture costs in the participant’s own units. If they remember missing a print cutoff, record the cutoff and how the job changed. If they say it took ages, ask what they had planned to do that afternoon. Do not turn an uncertain recollection into a precise savings claim. Identify which costs the customer experiences, which the designer absorbs, and which a manager would actually pay to remove. A late reply that only inconveniences a supplier can look severe in an interview and still have no buyer at the client company.",
        "Immediately afterwards, write a short account without feature names. Could a colleague tell where the problem began, who experienced it, and what the workaround achieved? Read back one uncertain point to the participant if they agreed to a follow-up. Keep material from each person identifiable in your private notes by a simple participant code. When preparing a public example, remove details that could identify the client or the job.",
      ],
    },
    {
      id: "weigh-evidence-before-choosing-a-prototype",
      title: "Test the riskiest assumption",
      summary:
        "Show a mockup to see whether someone understands a proof link. To find out whether they’ll send one to a paying client, offer to handle the next approval manually. Those tests answer different questions.",
      paragraphs: [
        "Write down the strongest evidence against your preferred explanation. Would clearer file names have fixed the confusion? Can the client approve an external link on their work phone? Would a person who benefited last month have another job coming up soon enough to test a prototype? Take one unresolved question into a practical test. A paper mockup showing which file was approved can test comprehension. Only an invitation used with a real client can test whether the designer is willing to introduce another tool into the relationship.",
        "Set a modest decision rule before the test. For this example, you might reserve a week to build a reusable proof link if two independent designers agree to try the manual version on their next eligible job. That is a threshold for spending your own week. It says nothing about the size of the market. If both decline, ask where the request became impractical and keep that answer alongside the interview notes.",
        "Before promising a pilot date, check who else has to agree. If the client must approve new tools, ask the designer how their last approval request went.",
      ],
    },
    {
      id: "turn-the-notes-into-a-first-offer",
      title: "Make an offer they can try",
      summary:
        "Finish with the next job and a specific offer. “When you send Thursday’s menu, can I set up a link that records which file the client approves?” A date, a file, and permission to try tell you what to build next.",
      paragraphs: [
        "Close the loop with the people who helped. Send a brief note sharing the decision their experience informed. If you invite them to try something, describe what is working, what you would do manually, and what they would need to supply. A participant who declines a pilot has already contributed valuable evidence. Leave their address off promotional lists unless they separately ask to hear about the product. Save the exact wording of any broader permission with your notes so a future teammate can honor it.",
        "Before writing the homepage, hand the one-page account to a colleague who missed the interviews. Ask them to describe the customer and make a prediction about the next job. If they can only repeat a slogan, bring back one actual sequence of actions. If they can explain why the old method works for some clients and fails for others, you have enough detail to choose your first audience and plan a useful follow-up.",
      ],
    },
  ],
  faqs: [
    {
      question: "How many customer interviews should a solo founder run?",
      answer:
        "Start with as many conversations as you can review carefully before the next product decision. Work in small rounds. If successive accounts reveal different jobs, narrow the recruiting criteria. If the stories repeat and you can predict the next obstacle, spend the next session observing someone try a solution.",
    },
    {
      question: "Can I show my prototype in a discovery interview?",
      answer:
        "Yes. Separate the discussion of past work from the prototype trial. Take notes on the existing workflow first. Then introduce a task and let the participant attempt it without a tour. You can compare what they said about yesterday with what they actually do today.",
    },
    {
      question: "What if users say they would pay for the idea?",
      answer:
        "Ask who purchased the last tool they used for this job and what the approval involved. Offer a small pilot with a clear price, scope, and end date if you can deliver it. Record a hypothetical preference separately from a purchase or an agreed next step.",
    },
    {
      question: "What should I do when the interviews disagree?",
      answer:
        "Find the circumstance that separates the stories. A freelancer can often change tools on their own. An employee may need a client or administrator to agree. Test those groups separately before averaging their answers or building features to satisfy both at once.",
    },
  ],
  sources: [
    {
      title: "GOV.UK Service Manual · In-depth interviews",
      url: "https://www.gov.uk/service-manual/user-research/using-in-depth-interviews",
      supports:
        "Preparing discussion guides and eliciting accounts of real experiences.",
    },
    {
      title: "GOV.UK Service Manual · Finding research participants",
      url: "https://www.gov.uk/service-manual/user-research/find-user-research-participants",
      supports:
        "Selecting and recruiting participants who match the research question.",
    },
  ],
  editionDate: "2026-01-04",
  updatedAt: "2026-12-11",
  relatedSlugs: ["recruit-beta-testers", "startup-landing-page"],
  cover: "/guides/customer-discovery-interviews.webp",
} satisfies GuideContent
