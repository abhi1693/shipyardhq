import { expect, it } from "vitest"
import { imageDimensions } from "@/lib/tools/image-export"

it("resizes proportionally from either axis and rounds a percentage to whole pixels", () => {
  expect(
    imageDimensions("landing-image-resizer", 800, 400, 100, "Height", 1),
  ).toEqual({ width: 200, height: 100 })
  expect(
    imageDimensions("landing-image-resizer", 800, 400, 100, "Width", 1),
  ).toEqual({ width: 100, height: 50 })
  expect(
    imageDimensions("landing-image-resizer", 3, 1, 50, "Percentage", 1),
  ).toEqual({ width: 2, height: 1 })
})
it("crops the longest fitting rectangle and rejects excessive output dimensions", () => {
  expect(
    imageDimensions("image-cropper", 300, 600, 0, "Width", 16 / 9),
  ).toEqual({ width: 300, height: 169 })
  expect(() =>
    imageDimensions("landing-image-resizer", 100, 100, 5000, "Width", 1),
  ).toThrow("24 megapixels")
})
