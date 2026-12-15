// Next 16.5.1 registers multiple onClose callbacks during partial rendering
// and not-found retries. Keep one listener per response, only for this hook.
// Revisit this patch on Next upgrades and remove it once upstream shares it.
const fs = require("node:fs")
const path = require("node:path")

function createCloseDispatcher() {
  const pending = new WeakMap()
  return function onPageClose(res, callback) {
    if (res.closed) {
      callback()
      return
    }

    const callbacks = pending.get(res)
    if (callbacks) {
      callbacks.push(callback)
      return
    }

    const queue = [callback]
    pending.set(res, queue)
    res.once("close", () => {
      pending.delete(res)
      for (const fn of queue) fn.call(res)
    })
  }
}

const original = `onClose: (callback)=>{
                            if (res.closed) {
                                callback();
                            } else {
                                res.once('close', callback);
                            }
                        },`
const replacement = "onClose: (callback)=>shipyardPageClose(res, callback),"
const dispatcher = `const shipyardPageClose = (${createCloseDispatcher.toString()})();`
const footer = "//# sourceMappingURL=app-page-runtime.js.map"

function patchTemplate(source, version) {
  if (version !== "16.5.1") {
    throw new Error(`Review the Next.js onClose patch for version ${version}`)
  }
  if (source.includes(replacement) && source.includes(dispatcher)) return source
  if (source.split(original).length !== 2 || !source.endsWith(footer)) {
    throw new Error("Unexpected Next.js app-page-runtime template")
  }

  // Keep existing line numbers for the rest of the generated runtime.
  return source
    .replace(
      original,
      replacement + "\n".repeat(original.split("\n").length - 1),
    )
    .replace(footer, () => `${dispatcher}\n${footer}`)
}

if (require.main === module) {
  const manifest = require.resolve("next/package.json")
  const { version } = require(manifest)
  for (const variant of ["dist", "dist/esm"]) {
    const file = path.join(
      path.dirname(manifest),
      variant,
      "build/templates/app-page-runtime.js",
    )
    const source = fs.readFileSync(file, "utf8")
    const patched = patchTemplate(source, version)
    if (source !== patched) fs.writeFileSync(file, patched)
  }
}

module.exports = { createCloseDispatcher, patchTemplate }
