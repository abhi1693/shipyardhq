import { auth } from "@clerk/nextjs/server"
import { z } from "zod"
import {
  chatRetrieval,
  discoveryTextPage,
  searchDiscoveryIndex,
} from "@/lib/server/search/discovery-search"
import {
  chatStarters,
  discoveryResultType,
  SHIPYARD_SEARCH_ORIGIN,
} from "@/lib/site-search"
import {
  chatPlacementInstructions,
  relevantChatPlacements,
} from "@/lib/server/search/chat-sponsors"
import { getActivePreferredProducts } from "@/lib/server/search/preferred-products"
import {
  collectionLink,
  formatChatRecommendations,
} from "@/lib/server/search/chat-recommendations"
import {
  asksForCollection,
  chatCollectionLinks,
  getDiscoveryCollections,
  namedAlternativeReply,
} from "@/lib/server/search/discovery-collections"
import {
  CHAT_UNAVAILABLE,
  CHAT_SCOPE_REPLY,
  completedChatHistory,
  gatewayBlockReply,
  guestChatLimitReply,
} from "@/lib/server/search/chat-feedback"
import { reserveGuestChatPrompt } from "@/lib/server/search/guest-chat-quota"

const chatRequest = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(32000),
      }),
    )
    .min(1),
  stream: z.boolean().default(true),
})

function sendChatReply(content: string, stream: boolean) {
  const headers = { "Cache-Control": "no-store" }
  if (!stream)
    return Response.json(
      {
        choices: [
          { message: { role: "assistant", content }, finish_reason: "stop" },
        ],
      },
      { headers },
    )

  const chunk = JSON.stringify({ choices: [{ delta: { content } }] })
  return new Response(`data: ${chunk}\n\ndata: [DONE]\n\n`, {
    headers: { ...headers, "Content-Type": "text/event-stream" },
  })
}

function unavailable(stream: boolean, status?: number) {
  if (stream) return sendChatReply(CHAT_UNAVAILABLE, true)
  return Response.json(
    { error: CHAT_UNAVAILABLE },
    { status: status && status >= 400 ? status : 503 },
  )
}

export async function POST(request: Request) {
  const body = chatRequest.safeParse(await request.json().catch(() => null))
  const latest = body.data?.messages.at(-1)
  if (!body.success || latest?.role !== "user" || !latest.content.trim()) {
    return Response.json(
      { error: "A user question is required." },
      { status: 400 },
    )
  }
  const { stream } = body.data
  const { userId } = await auth()
  if (!userId) {
    const retryAfter = await reserveGuestChatPrompt(request.headers).catch(
      () => null,
    )
    if (retryAfter === null) return unavailable(stream)
    if (retryAfter > 0) {
      const message = guestChatLimitReply(retryAfter)
      const reply = stream
        ? sendChatReply(message, true)
        : Response.json(
            { error: message },
            { status: 429, headers: { "Cache-Control": "no-store" } },
          )
      reply.headers.set("Retry-After", String(retryAfter))
      return reply
    }
  }
  const messages = completedChatHistory(body.data.messages)
  const search = await searchDiscoveryIndex(
    messages,
    "chat",
    AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
  ).catch(() => null)
  const data = await search?.json().catch(() => null)
  const searchBlock = gatewayBlockReply(data)
  if (searchBlock) return sendChatReply(searchBlock, stream)
  if (
    !search?.ok ||
    data?.success !== true ||
    !Array.isArray(data.result?.chunks)
  ) {
    return unavailable(stream, search?.status)
  }
  const urls: URL[] = []
  for (const chunk of data.result.chunks) {
    const url = discoveryTextPage(chunk)
    if (url) urls.push(url)
  }
  const standalone = data.result.search_query
  const query =
    typeof standalone === "string" && standalone.trim()
      ? standalone
      : latest.content
  const collectionQuery = asksForCollection(latest.content)
    ? latest.content
    : query
  const hasCollectionHit = urls.some((url) => {
    const kind = discoveryResultType(url.pathname)?.type
    return kind && kind !== "product" && kind !== "maker"
  })
  const collections =
    asksForCollection(collectionQuery) || hasCollectionHit
      ? chatCollectionLinks(
          collectionQuery,
          await getDiscoveryCollections(collectionQuery),
          urls,
        )
      : []
  if (!urls.length && !collections.length)
    return sendChatReply(CHAT_SCOPE_REPLY, stream)
  if (messages.length === 1 && collections.length) {
    const comparison = await namedAlternativeReply(latest.content, collections)
    if (comparison) return sendChatReply(comparison, stream)
  }
  const named = collections.filter((page) => page.named)
  if (
    named.length === 1 &&
    /^(?:(?:please|can you)\s+)?(?:give me|share|send me|show me)\s+(?:the |a )?link to\b/i.test(
      latest.content.trim(),
    )
  )
    return sendChatReply(collectionLink(named[0]), stream)
  const placements = await getActivePreferredProducts().catch(() => null)
  const eligible = placements ?? []
  const sponsors = relevantChatPlacements(eligible, urls, query)
  if (
    messages.length > 1 &&
    typeof standalone === "string" &&
    standalone.trim() &&
    standalone !== latest.content
  ) {
    messages[messages.length - 1] = {
      role: "user",
      content: `${latest.content}\n\nSearch context: ${standalone}`,
    }
  }
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(90000)])
  const structured = eligible.length > 0 || collections.length > 0
  const cacheAnswer =
    placements !== null &&
    !structured &&
    messages.length === 1 &&
    chatStarters.includes(latest.content)
  function complete(instructions: string, streaming: boolean) {
    return fetch(`${SHIPYARD_SEARCH_ORIGIN}/chat/completions`, {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Accept: streaming ? "text/event-stream" : "application/json",
        "cf-ai-search-source": "snippet-chat-completions",
      },
      body: JSON.stringify({
        messages: [{ role: "system", content: instructions }, ...messages],
        stream: streaming,
        ai_search_options: {
          retrieval: chatRetrieval,
          reranking: { enabled: true },
          cache: {
            enabled: cacheAnswer,
            cache_threshold: "super_strict_match",
          },
          query_rewrite: { enabled: false },
        },
      }),
      signal,
    }).catch(() => null)
  }

  const instructions = chatPlacementInstructions(
    sponsors,
    structured,
    collections,
  )
  let response = await complete(instructions, stream && !structured)
  for (let attempt = 0; structured && response?.ok; attempt++) {
    const completion = await response.json().catch(() => null)
    const blocked = gatewayBlockReply(completion)
    if (blocked) return sendChatReply(blocked, stream)
    if (!completion || completion.error || completion.success === false)
      return unavailable(stream)
    const content = completion.choices?.[0]?.message?.content
    const answer =
      typeof content === "string"
        ? formatChatRecommendations(content, eligible, collections)
        : null
    if (answer) {
      if (stream) return sendChatReply(answer, true)
      completion.choices[0].message.content = answer
      return Response.json(completion, {
        headers: { "Cache-Control": "no-store" },
      })
    }
    if (attempt) return unavailable(stream)
    response = await complete(
      instructions + "\nReturn the JSON object in the requested format.",
      false,
    )
  }
  if (
    !response?.ok ||
    response.headers.get("content-type")?.includes("application/json")
  ) {
    const payload = await response?.json().catch(() => null)
    const blocked = gatewayBlockReply(payload)
    if (blocked) return sendChatReply(blocked, stream)
    if (
      response?.ok &&
      typeof payload?.choices?.[0]?.message?.content === "string"
    ) {
      if (stream) return sendChatReply(payload.choices[0].message.content, true)
      return Response.json(payload, {
        headers: { "Cache-Control": "no-store" },
      })
    }
    return unavailable(stream, response?.status)
  }
  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type":
        response.headers.get("content-type") ??
        (stream ? "text/event-stream" : "application/json"),
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  })
}
