import qrcode from "qrcode-generator"

export function urlQrSvg(url: URL) {
  // Version 40 with medium error correction holds up to 2,331 bytes.
  if (url.href.length > 2331)
    throw new Error("This URL is too long for a QR code. Try a shorter link.")
  const code = qrcode(0, "M")
  code.addData(url.href)
  code.make()
  return code.createSvgTag({ cellSize: 4, margin: 16, scalable: true })
}
