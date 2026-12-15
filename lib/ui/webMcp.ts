// Declarative WebMCP keeps the native submit button as the review step.
// Browsers without support ignore these attributes.
export function reviewableForm(toolname: string, tooldescription: string) {
  return { toolname, tooldescription }
}
