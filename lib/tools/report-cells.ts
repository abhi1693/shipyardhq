export function csvCell(value: string) {
  // Keep externally supplied titles and descriptions literal in spreadsheet apps.
  const literal = /^\s*[=+@-]/.test(value) ? "'" + value : value
  return '"' + literal.replaceAll('"', '""') + '"'
}
export function markdownCell(value: string) {
  return value.replace(/([\\`*_[\]<>|])/g, "\\$1").replace(/[\r\n]+/g, " ")
}
