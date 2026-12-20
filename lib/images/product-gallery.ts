export const PRODUCT_GALLERY_MAIN_IMAGE_QUALITY = 85
export const PRODUCT_GALLERY_MAIN_IMAGE_SIZES =
  "(max-width: 680px) calc(100vw - 36px), (max-width: 1023px) calc(100vw - 284px), (max-width: 1150px) calc(100vw - 464px), (max-width: 1622px) calc(72vw - 212px), 989px"
export const PRODUCT_GALLERY_MAIN_IMAGE_WIDTHS = [
  360, 414, 640, 768, 1024, 1280,
] as const
export const PRODUCT_GALLERY_MAIN_IMAGE_DEFAULT_WIDTH = 768

export type DirectProductGalleryImage = {
  originalSrc: string
  src: string
  srcSet: string
  sizes: string
}
