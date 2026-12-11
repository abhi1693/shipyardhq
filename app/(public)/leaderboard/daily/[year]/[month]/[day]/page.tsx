import { createArchivePage } from "@/app/(public)/leaderboard/archive-page"

const archive = createArchivePage("day")

export const generateMetadata = archive.generateMetadata
export default archive.ArchivePage
