import { randomUUID } from "node:crypto"
import WebSocket from "ws"
import { z } from "zod"
import { prompts } from "./prompts"
import { articleSchema, briefSchema, verdictSchema } from "./policy"

const schemas = {
  research: briefSchema,
  drafting: articleSchema,
  reviewing: verdictSchema,
}
const disabled = [
  "shell_tool",
  "unified_exec",
  "shell_snapshot",
  "apps",
  "hooks",
  "plugins",
  "remote_plugin",
  "multi_agent",
  "multi_agent_v2",
  "code_mode",
  "browser_use",
  "browser_use_external",
  "in_app_browser",
  "computer_use",
  "image_generation",
  "view_image",
  "memories",
  "skill_search",
  "skill_mcp_dependency_install",
  "goals",
  "sleep_tool",
  "request_permissions_tool",
]

export async function runEditor<T extends keyof typeof prompts>(
  stage: T,
  evidence: unknown,
): Promise<z.output<(typeof schemas)[T]>> {
  const {
    BLOG_CODEX_URL: url,
    BLOG_CODEX_TOKEN: token,
    BLOG_CODEX_MODEL: model = "astra",
  } = process.env
  if (!url || !token || !model || !/^wss?:\/\//.test(url))
    throw Error("Blog editor unavailable")
  const profile = "shipyard-blog-" + randomUUID()
  const research = stage === "research"
  const outputSchema = z.toJSONSchema(schemas[stage], {
    target: "draft-7",
    override: ({ jsonSchema: s }) => {
      for (const key of [
        "$schema",
        "format",
        "pattern",
        "maxLength",
        "minLength",
        "minItems",
        "maxItems",
      ])
        delete s[key]
    },
  })
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, {
      headers: { Authorization: "Bearer " + token },
      maxPayload: 1024 * 1024,
      handshakeTimeout: 10000,
    })
    const fail = () => {
      reject(Error("Editorial run failed"))
      ws.terminate()
    }
    const timer = setTimeout(fail, 240000)
    const send = (method: string, params: unknown, id?: number) =>
      ws.send(JSON.stringify({ id, method, params }))
    ws.on("error", fail)
    ws.on("close", () => {
      clearTimeout(timer)
      reject(Error("Editor disconnected"))
    })
    ws.on("open", () =>
      send(
        "initialize",
        {
          clientInfo: { name: "shipyard-blog", version: "1" },
          capabilities: { experimentalApi: true },
        },
        1,
      ),
    )
    let threadId: string | undefined,
      turnId: string | undefined,
      output = "",
      searches = 0
    ws.on("message", (raw) => {
      try {
        const { id, method, result, error, params } = JSON.parse(raw.toString())
        if (error || method === "error" || (method && id != null)) return fail()
        if (id === 1) {
          send("initialized", {})
          send("config/read", { includeLayers: false }, 2)
        }
        if (id === 2) {
          if (
            !result.config ||
            Object.keys(
              result.config.mcp_servers ?? result.config.mcpServers ?? {},
            ).length
          )
            return fail()
          send(
            "thread/start",
            {
              model,
              ephemeral: true,
              approvalPolicy: "never",
              permissions: profile,
              config: {
                developer_instructions: prompts[stage],
                project_doc_max_bytes: 0,
                web_search: research ? "live" : "disabled",
                permissions: {
                  [profile]: {
                    filesystem: { "/": "deny" },
                    network: { enabled: false },
                  },
                },
                features: {
                  ...Object.fromEntries(disabled.map((name) => [name, false])),
                  code_mode_host: research,
                },
              },
            },
            3,
          )
        }
        if (id === 3) {
          if (
            result.activePermissionProfile?.id !== profile ||
            result.activePermissionProfile.extends != null ||
            !result.thread.id
          )
            return fail()
          threadId = result.thread.id
          send(
            "turn/start",
            {
              threadId,
              input: [{ type: "text", text: JSON.stringify(evidence) }],
              outputSchema,
            },
            4,
          )
        }
        if (id === 4) {
          if (!result.turn.id || (turnId && turnId !== result.turn.id))
            return fail()
          turnId = result.turn.id
        }
        if (!threadId || params?.threadId !== threadId) return
        if (method === "item/started" || method === "item/completed") {
          turnId ??= params.turnId
          if (!turnId || turnId !== params.turnId) return fail()
          const item = params.item
          if (
            [
              "commandExecution",
              "fileChange",
              "mcpToolCall",
              "dynamicToolCall",
            ].includes(item.type)
          )
            return fail()
          if (item.type === "webSearch") {
            if (!research) return fail()
            if (method === "item/completed" && ++searches > 12) return fail()
          }
          if (
            method === "item/completed" &&
            item.type === "agentMessage" &&
            (!item.phase || item.phase === "final_answer")
          )
            output = item.text
        }
        if (method === "turn/completed") {
          if (
            !turnId ||
            params.turn.id !== turnId ||
            params.turn.status !== "completed" ||
            (research && !searches)
          )
            return fail()
          const value = schemas[stage].parse(JSON.parse(output)) as z.output<
            (typeof schemas)[T]
          >
          resolve(value)
          ws.close()
        }
      } catch {
        fail()
      }
    })
  })
}
