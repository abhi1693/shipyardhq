import type { GuideContent } from "../types"

export default {
  slug: "user-onboarding-first-value",
  eyebrow: "User onboarding",
  title: "User onboarding: get customers to their first useful result",
  metaDescription:
    "Map a new user’s path from signup to first value. Test empty states, permission handoffs, and recovery with a worked appointment-reminder example.",
  lede: "A salon owner hovers over “Send.” Will that reminder go to their own phone or to tomorrow’s client? No welcome tour can fix an ambiguous button at that moment.",
  example: {
    title: "Three states for a first reminder",
    rows: [
      {
        label: "Preview",
        text: "See the message and appointment time. Nobody receives anything.",
      },
      {
        label: "Test",
        text: "Send a single reminder to the owner’s own phone.",
      },
      {
        label: "Live",
        text: "Confirm which clients will receive reminders and when.",
      },
    ],
  },
  directAnswer:
    "Make the recipient visible before the click. Then give the owner a way to check, pause, or correct what they scheduled.",
  sections: [
    {
      id: "define-the-moment-someone-gets-a-useful-result",
      title: "Name two milestones",
      summary:
        "A test arriving on the owner’s phone is a result they can verify today. A client receiving the right reminder is a later business outcome. Track both, especially when the next appointment is days away.",
      paragraphs: [
        "Write the result as a sentence in the past tense. “The owner sent a test reminder to their own phone and saw the right appointment details” is a good first-session milestone. “A real client received a reminder before an appointment” is a later milestone. Keep both if an appointment may be several days away. That distinction gives you a task someone can finish immediately without pretending the business outcome has already happened. It also makes your follow-up more considerate. A quiet account might simply be waiting for its first scheduled send.",
        "Recruit one person who recently bought or tried a similar tool. Ask what they expected to be holding, seeing, or doing when setup was complete. If their answer differs from yours, inspect a recent appointment together using invented names. They may need confirmation of the time zone, a way to preview the wording, or assurance that a customer cannot reply to the owner’s private number. A test that ignores those questions may certify a setup no buyer is comfortable enabling.",
      ],
    },
    {
      id: "walk-the-path-with-a-completely-fresh-account",
      title: "Start with an empty account",
      summary:
        "Follow the signup link on a phone. Open verification on a second device. Write down every field you had to fill before a test arrived, and postpone questions that do nothing to deliver that first message.",
      paragraphs: [
        "Put each step in one of three groups. Some steps are essential to deliver the test reminder. Others matter when the customer starts contacting clients. A third group is useful mostly to your team, such as asking how the owner heard about the product. Move optional questions past the first result when you can. Explain necessary ones in place. If a phone number is required for the test, say which number will receive the message and whether it will be saved. Avoid making somebody guess why the product needs contact details at this stage.",
        "Measure waiting as well as clicking. If a test message can take a minute, show the state while the owner waits and tell them how to check the destination. Provide a safe retry that does not create a burst of duplicate messages. A user who has no idea whether the first click worked may leave, or may click repeatedly and conclude the service is unreliable as soon as the delayed messages arrive together.",
      ],
    },
    {
      id: "give-the-empty-state-a-working-example",
      title: "Give the owner a safe rehearsal",
      summary:
        "Provide an editable sample appointment with fictional details. Move Tuesday’s appointment by one hour and show how the reminder changes. Keep sample activity out of reports about real customers.",
      paragraphs: [
        "Choose sensible defaults and reveal the consequences. A reminder scheduled a day before an appointment needs a time zone, a destination, and a policy for bookings made at short notice. A useful preview might say that an appointment at ten on Tuesday generates a reminder at ten on Monday in the salon’s time zone. Change one value and let the owner see the preview change with it. A paragraph of instructions is often less effective than this single visible relationship.",
        "Make a deliberate distinction between preview, test, and live. Give the button for the test a label that names the recipient. Put an explicit confirmation before messages go to real clients. Give the owner a way to check which appointments are scheduled and pause them. An onboarding flow can be fast while still allowing a buyer to inspect a consequential action. In this example, the easiest way to build confidence is to demonstrate that a harmless rehearsal stays harmless.",
      ],
    },
    {
      id: "ask-for-access-when-its-purpose-becomes-clear",
      title: "Explain the permission at the point of use",
      summary:
        "Name the calendar to connect and show which one was selected. Give the owner a route back after a denied permission. If a receptionist needs approval, let them forward the request and resume the same workspace.",
      paragraphs: [
        "Plan for an ordinary permission denial. Return to a page that explains what still works, how to try again, and where a previous selection can be changed. Preserve progress from before the redirect. Test the case where the user chooses the wrong account and notices only when the appointment list is empty. A message that says “Connected” is technically true and operationally unhelpful if the owner cannot tell which calendar is connected.",
        "Notice when a second person controls a prerequisite. A receptionist might want the tool but need the salon owner to grant access. Provide a concise explanation they can send to that person and a way to resume without rebuilding the workspace. Record the account as waiting on an administrator if you know that is the case. A personal welcome message asking why the receptionist abandoned the product would misunderstand what they are trying to do.",
      ],
    },
    {
      id: "observe-hesitation-without-coaching-it-away",
      title: "Listen for the risky click",
      summary:
        "Ask a newcomer to send a reminder only to themselves. When they pause, ask what they expect the button to do. Change the wording or preview, then watch someone new attempt the same task without coaching.",
      paragraphs: [
        "Give a new participant a realistic task. Ask them to arrange a test reminder for an appointment tomorrow and explain how they would make sure it reaches only them. Leave the interface in its normal starting state. Watch where the participant looks before clicking and what they check afterwards. If they ask whether a button will message customers, notice the wording around it. Record any assistance you provide and resume the task. One successful test with coaching can reveal more than several perfectly rehearsed demonstrations.",
        "Keep a short observation log with the screen, the participant’s expectation, the action they took, and the outcome. For example, the owner chose “Send” expecting a preview and stopped when the page asked for a client number. A reasonable fix might be renaming the action and supplying a test destination. Changing the color of the button would leave the uncertainty intact. Try the revised path with another person who has never seen the old wording.",
        "Test at least one recovery path during each round. Enter a malformed phone number, navigate back after the preview, or close the tab while a reminder is being prepared. Tell the participant when a failure is part of the exercise. Check whether their entered appointment survives, where the error is displayed, and whether they can explain the next step. People will encounter these cases without a founder available to rescue the session.",
      ],
    },
    {
      id: "follow-up-at-the-point-where-work-resumes",
      title: "Follow up when the task resumes",
      summary:
        "Send setup help to the person who needs access and delivery help to the person whose test failed. If tomorrow’s reminder is already scheduled, let it run. Check what happened after the appointment becomes eligible.",
      paragraphs: [
        "Define a small event trail for new accounts. You might record that a test reminder was requested, accepted by the delivery provider, and confirmed by the owner. Keep the meanings distinct. A provider accepting a message does not prove a person read it. Use the later appointment result to assess whether the tool entered the business routine. Count unique eligible accounts, exclude internal demonstrations, and keep track of which accounts have actually reached their first appointment date.",
        "Write follow-ups for specific unfinished tasks. Someone who has previewed a reminder but lacks calendar permissions needs an invitation for the administrator. Someone whose test failed needs a way to verify the destination and retry. Someone whose reminder is scheduled for tomorrow may need nothing at all. Read each message in the context of the current screen. If the customer already completed the requested action, cancel the prompt instead of sending a generic day-three email.",
        "Decide what you will change next from the combination of observation and outcome. Suppose ten owners began setup, six sent themselves a test, and two enabled a real appointment. Before removing a step, ask the other four test senders whether they had an eligible appointment and permission to message that client. Some may have learned that the tool cannot fit their workflow. Others may be ready but unable to see the live switch. Those explanations deserve different product work.",
      ],
    },
  ],
  faqs: [
    {
      question: "What is a good activation metric for onboarding?",
      answer:
        "Choose a completed action that reflects the customer’s first useful result. Document who can perform it and what counts as success. Pair an immediate rehearsal with a later real-world milestone if the natural work cycle is longer than the first session.",
    },
    {
      question: "Should I require a product tour?",
      answer:
        "A tour can help explain an unfamiliar workflow when the user can skip and reopen it. First test whether a clear empty state, a realistic example, and feedback on actions let people succeed without a tour. Watch a first-time user attempt the task.",
    },
    {
      question: "How do I onboard users who need administrator approval?",
      answer:
        "Let them complete a safe preview, explain the exact permission needed, and give them a short request they can forward. Preserve their progress and send the administrator back to the relevant workspace. Track this waiting period separately from voluntary abandonment.",
    },
    {
      question: "Why are people signing up but never activating?",
      answer:
        "Check whether they understand the promise, have the required input, trust the requested access, and know when the task is finished. Observe a fresh account on the device they use. A missing prerequisite calls for a different fix from an unclear button.",
    },
  ],
  sources: [
    {
      title: "GOV.UK Service Manual · Moderated usability testing",
      url: "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing",
      supports: "Observing participants as they attempt realistic tasks.",
    },
    {
      title: "W3C WAI · Form instructions",
      url: "https://www.w3.org/WAI/tutorials/forms/instructions/",
      supports:
        "Explaining required inputs and formats where users enter them.",
    },
  ],
  editionDate: "2026-05-13",
  updatedAt: "2026-12-11",
  relatedSlugs: ["recruit-beta-testers", "launch-analytics-plan"],
  cover: "/guides/user-onboarding-first-value.webp",
} satisfies GuideContent
