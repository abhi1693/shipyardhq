import { Placement } from "@/components/molecules/Placement"

type Props = { exclude?: string; asListItem?: boolean; guideCard?: boolean }

export function PromotedListing(props: Props) {
  return <Placement sku="promoted" requestSample {...props} />
}
