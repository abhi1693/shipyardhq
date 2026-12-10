import { createArchivePage } from "@/app/(public)/leaderboard/archive-page"

const archive = createArchivePage("week")

export const generateMetadata = archive.generateMetadata
export default archive.ArchivePage
