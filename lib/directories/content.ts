import { linkLabels, reciprocalLabels, type Directory } from "./catalog"
import { directoryCovers } from "./media"

export const submissionFaqs = [
  {
    question: "Which directories can I submit to for free?",
    answer:
      "Free and freemium listings both have a no-cost route. A freemium site can charge for faster review, a launch date or a different type of link. A paid listing may also mean a one-time developer registration fee.",
  },
  {
    question: "What does a conditional link mean?",
    answer:
      "The directory may change how it links to your site based on your plan, launch ranking or verification. A dofollow label describes a regular link. Nofollow and sponsored describe attributes on that link. None guarantees a ranking change.",
  },
  {
    question: "Do I have to link back to the directory?",
    answer:
      "A reciprocal link goes from your website to the directory, often through a badge. The no-link-back filter includes sites with optional badges and excludes sites whose requirements we could not verify.",
  },
  {
    question: "How should I use Domain Rating?",
    answer:
      "Ahrefs measures the strength of a domain’s backlink profile on a 0–100 scale. This includes the whole host, even for a single marketplace. A high score does not predict approval, referral traffic or the value of a specific listing.",
  },
  {
    question: "How does Shipyard check the listings?",
    answer:
      "We review official submission pages, documentation and public examples. A sample link shows how one page works and can vary by plan. Unverified means we could not confirm a policy. The guide and the rating have separate check dates.",
  },
]

export function readingFor(item: Directory) {
  const launch = item.category === "launches"
  return launch
    ? {
        slug: "product-launch-checklist",
        title: "Product launch checklist",
        cover: directoryCovers.launch,
      }
    : {
        slug: "submit-product-to-directories",
        title: "Prepare a directory listing",
        cover: directoryCovers.catalog,
      }
}
export function guideTitle(item: Pick<Directory, "name" | "headline">) {
  return item.headline ?? item.name + " submission guide"
}

export function guideDescription(item: Directory) {
  return item.searchDescription ?? item.summary
}

export function guideFacts(item: Directory) {
  const { name } = item
  return [
    {
      question: "How much does it cost to submit to " + name + "?",
      answer: item.priceNote,
    },
    {
      question: "How does " + name + " link to my website?",
      answer: item.linkNote,
    },
    {
      question: "What happens after I submit to " + name + "?",
      answer: item.review,
    },
  ]
}

export function linkDescription(item: Directory) {
  return [
    linkLabels[item.linkType] + " link",
    "Link back: " + reciprocalLabels[item.reciprocal],
  ].join(" · ")
}
