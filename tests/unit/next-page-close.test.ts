// @vitest-environment node
import { EventEmitter, once } from "node:events"
import { readFileSync } from "node:fs"
import { createServer, get } from "node:http"
import { createRequire } from "node:module"
import { describe, expect, it, vi } from "vitest"

const require = createRequire(import.meta.url)
const {
  createCloseDispatcher,
  patchTemplate,
} = require("../../scripts/patch-next-close.cjs")

describe("Next.js page close patch", () => {
  it.each(["dist", "dist/esm"])(
    "patches %s exactly once and rejects drift",
    (dir) => {
      const source = readFileSync(
        require.resolve(`next/${dir}/build/templates/app-page-runtime.js`),
        "utf8",
      )
      const version = require("next/package.json").version
      const patched = patchTemplate(source, version)
      expect(patched.match(/shipyardPageClose\(res, callback\)/g)).toHaveLength(
        1,
      )
      expect(patchTemplate(patched, version)).toBe(patched)
      expect(() => patchTemplate(source, "17.0.0")).toThrow(/Review/)
      expect(() => patchTemplate("", version)).toThrow(/Unexpected/)
    },
  )

  it("preserves duplicate calls, ordering, receiver and late registration", () => {
    const register = createCloseDispatcher()
    const res = Object.assign(new EventEmitter(), { closed: false })
    const seen: unknown[] = []
    const callback = function (this: EventEmitter) {
      seen.push(this)
    }
    const external = vi.fn()
    res.once("close", external)
    register(res, callback)
    register(res, () => seen.push("middle"))
    register(res, callback)
    expect(res.listenerCount("close")).toBe(2)
    res.closed = true
    res.emit("close")
    res.emit("close")
    register(res, () => seen.push("late"))
    expect(seen).toEqual([res, "middle", res, "late"])
    expect(external).toHaveBeenCalledTimes(1)
    expect(res.listenerCount("close")).toBe(0)
  })

  it("isolates concurrent streamed responses and client disconnects", async () => {
    const register = createCloseDispatcher()
    const results = new Map()
    const server = createServer((req, res) => {
      const seen: number[] = []
      const before = res.listenerCount("close")
      for (let i = 0; i < 24; i++) register(res, () => seen.push(i))
      const added = res.listenerCount("close") - before
      res.once("close", () => {
        results.set(req.url, {
          seen,
          added,
          flushed: res.writableFinished,
          left: res.listenerCount("close"),
        })
        if (results.size === 12) server.emit("allClosed")
      })
      res.write("first")
      if (req.url?.startsWith("/stream/")) setImmediate(() => res.end("last"))
    })
    server.listen(0, "127.0.0.1")
    await once(server, "listening")
    try {
      const address = server.address()
      if (!address || typeof address === "string")
        throw new Error("Missing port")
      const done = once(server, "allClosed")
      for (let i = 0; i < 12; i++) {
        const path = i % 2 ? "/stream/" : "/abort/"
        get(
          `http://127.0.0.1:${address.port}${path}${i}`,
          { agent: false },
          (response) => {
            if (i % 2) response.resume()
            else response.once("data", () => response.destroy())
          },
        )
      }
      await done
      for (const [url, result] of results) {
        expect(result).toEqual({
          seen: Array.from({ length: 24 }, (_, i) => i),
          added: 1,
          flushed: url.startsWith("/stream/"),
          left: 0,
        })
      }
    } finally {
      server.closeAllConnections()
      server.close()
    }
  })
})
