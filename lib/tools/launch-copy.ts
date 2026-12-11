const characterNames: Record<number, string> = {
  0xa0: "Non-breaking space",
  0xad: "Soft hyphen",
  0x200b: "Zero-width space",
  0x200c: "Zero-width non-joiner",
  0x200d: "Zero-width joiner",
  0x200e: "Left-to-right mark",
  0x200f: "Right-to-left mark",
  0x202f: "Narrow non-breaking space",
  0x2060: "Word joiner",
  0xfeff: "Byte order mark / zero-width no-break space",
}

export function inspectInvisibleCharacters(text: string) {
  const found = new Map<number, { count: number; positions: string[] }>()
  const lines = text.split(/\r\n|[\r\n\u2028\u2029]/u)
  for (const [line, value] of lines.entries()) {
    let column = 0
    for (const character of value) {
      column++
      if (!/[\p{Cf}\u00a0\u202f]/u.test(character)) continue
      const code = character.codePointAt(0)!
      const group = found.get(code) ?? { count: 0, positions: [] }
      group.count++
      if (group.positions.length < 5)
        group.positions.push(`${line + 1}:${column}`)
      found.set(code, group)
    }
  }
  if (!found.size) return "No formatting controls or non-breaking spaces found."
  return Array.from(
    found,
    ([code, group]) =>
      `${characterNames[code] ?? "Unicode format control"} (U+${code.toString(16).toUpperCase().padStart(4, "0")}) · ${group.count} found · Line:column ${group.positions.join(", ")}${group.count > 5 ? ", …" : ""}`,
  ).join("\n")
}

export function contrastRatio(text: string, background: string) {
  function luminance(hex: string) {
    let digits = hex.trim().replace(/^#/, "")
    if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(digits)) return null
    if (digits.length === 3) digits = [...digits].map((c) => c + c).join("")
    const [r, g, b] = digits.match(/../g)!.map((pair) => {
      const c = parseInt(pair, 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const a = luminance(text),
    b = luminance(background)
  return a == null || b == null
    ? null
    : (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
