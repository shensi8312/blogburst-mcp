#!/usr/bin/env node
/**
 * BlogBurst MCP Server
 *
 * Exposes BlogBurst's REST API as MCP tools so any MCP-compatible client
 * (Claude Desktop, Cursor, Windsurf, etc.) can drive BlogBurst — the autonomous
 * social media operator — directly from chat.
 *
 * Public tools (no BlogBurst account needed) work out of the box and are rate-
 * limited per IP. Authenticated tools require setting BLOGBURST_API_KEY in the
 * environment (get yours at https://blogburst.ai/dashboard/api-keys).
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js'

const API_BASE = process.env.BLOGBURST_API_BASE ?? 'https://api.blogburst.ai/api/v1'
const API_KEY = process.env.BLOGBURST_API_KEY ?? ''

type JsonObject = Record<string, unknown>

async function apiCall(
  method: 'GET' | 'POST',
  path: string,
  body?: JsonObject,
  requireAuth = false,
): Promise<unknown> {
  if (requireAuth && !API_KEY) {
    throw new Error(
      'This tool requires a BlogBurst API key. Set BLOGBURST_API_KEY in your environment. Get one at https://blogburst.ai/dashboard/api-keys.',
    )
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (requireAuth && API_KEY) headers['X-API-Key'] = API_KEY

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`BlogBurst API ${res.status}: ${text.slice(0, 400)}`)
  }
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const tools = [
  {
    name: 'generate_sample_posts',
    description:
      'Generate sample social media posts for a product or topic. No BlogBurst account required. Great first-touch tool — returns real platform-optimized posts (Twitter, Bluesky, LinkedIn, Telegram, Discord) in ~10 seconds. Rate-limited to 5 calls/hour/IP.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Product description or topic to generate posts about.',
        },
        platforms: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['twitter', 'bluesky', 'linkedin', 'telegram', 'discord'],
          },
          description: 'Platforms to generate posts for (max 3 per call).',
          default: ['twitter', 'bluesky'],
        },
        language: {
          type: 'string',
          description: 'Language code (e.g. "en", "zh", "es").',
          default: 'en',
        },
      },
      required: ['topic'],
    },
    requireAuth: false,
    call: (args: JsonObject) =>
      apiCall('POST', '/public/demo/generate', {
        topic: args.topic,
        platforms: args.platforms ?? ['twitter', 'bluesky'],
        language: args.language ?? 'en',
      }),
  },
  {
    name: 'brand_audit',
    description:
      'Score a brand\'s visibility in AI search engines (ChatGPT, Gemini, Perplexity) and return specific improvements. No BlogBurst account required. Rate-limited to 3 calls/day/IP.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Website domain (e.g. "stripe.com").' },
        brand_name: { type: 'string', description: 'Brand name. Optional; inferred from domain if omitted.' },
      },
      required: ['domain'],
    },
    requireAuth: false,
    call: (args: JsonObject) =>
      apiCall('POST', '/public/free-tools/brand-audit', {
        domain: args.domain,
        brand_name: args.brand_name,
      }),
  },
  {
    name: 'free_tool_generate',
    description:
      'Generate a single-platform post, a 7-day content calendar, or a hashtag list. No BlogBurst account required. Rate-limited to 3 calls/day/IP.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Product description or topic.' },
        platform: {
          type: 'string',
          description: 'Target platform (twitter, linkedin, instagram, bluesky, tiktok).',
          default: 'twitter',
        },
        tool_type: {
          type: 'string',
          enum: ['post', 'calendar', 'hashtag'],
          description: 'What to generate: a single post, a 7-day content calendar, or a hashtag list.',
        },
      },
      required: ['topic', 'tool_type'],
    },
    requireAuth: false,
    call: (args: JsonObject) =>
      apiCall('POST', '/public/free-tools/generate', {
        topic: args.topic,
        platform: args.platform ?? 'twitter',
        tool_type: args.tool_type,
      }),
  },
  {
    name: 'agent_chat',
    description:
      'Talk to BlogBurst\'s autonomous agent in natural language — configure auto-pilot, request post drafts, ask about performance. Requires BLOGBURST_API_KEY.',
    inputSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'What you want BlogBurst to do (e.g. "Turn on auto-pilot, 2 posts per day on Twitter and Bluesky").' },
        language: { type: 'string', default: 'en' },
      },
      required: ['message'],
    },
    requireAuth: true,
    call: (args: JsonObject) =>
      apiCall(
        'POST',
        '/assistant/agent-chat-v2',
        {
          messages: [{ role: 'user', content: args.message }],
          language: args.language ?? 'en',
        },
        true,
      ),
  },
  {
    name: 'get_autopilot',
    description: 'Check auto-pilot status (enabled, posts/day, connected platforms). Requires BLOGBURST_API_KEY.',
    inputSchema: { type: 'object', properties: {} },
    requireAuth: true,
    call: () => apiCall('GET', '/assistant/auto-pilot', undefined, true),
  },
  {
    name: 'set_autopilot',
    description: 'Configure auto-pilot: enable/disable, posts per day, active platforms. Requires BLOGBURST_API_KEY.',
    inputSchema: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        posts_per_day: { type: 'number' },
        platforms: {
          type: 'array',
          items: { type: 'string', enum: ['twitter', 'bluesky', 'telegram', 'discord'] },
        },
      },
    },
    requireAuth: true,
    call: (args: JsonObject) => apiCall('POST', '/assistant/auto-pilot', args, true),
  },
  {
    name: 'get_analytics',
    description: 'Get social media performance overview (views, followers, engagement). Requires BLOGBURST_API_KEY.',
    inputSchema: { type: 'object', properties: {} },
    requireAuth: true,
    call: () => apiCall('GET', '/assistant/analytics', undefined, true),
  },
  {
    name: 'get_daily_report',
    description: 'Get today\'s activity report — posts published, replies sent, engagement actions. Requires BLOGBURST_API_KEY.',
    inputSchema: { type: 'object', properties: {} },
    requireAuth: true,
    call: () => apiCall('GET', '/assistant/daily-report', undefined, true),
  },
  {
    name: 'get_trending_topics',
    description: 'Get trending topics in your niche (from HackerNews, Reddit, Google Trends). Requires BLOGBURST_API_KEY.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', default: 5 },
      },
    },
    requireAuth: true,
    call: (args: JsonObject) =>
      apiCall('GET', `/assistant/trending-topics?limit=${args.limit ?? 5}`, undefined, true),
  },
  {
    name: 'seo_audit',
    description: 'Run an SEO audit on your configured site. Requires BLOGBURST_API_KEY.',
    inputSchema: { type: 'object', properties: {} },
    requireAuth: true,
    call: () => apiCall('POST', '/assistant/seo-audit', {}, true),
  },
  {
    name: 'geo_audit',
    description: 'Run a GEO (AI search) audit — ChatGPT/Perplexity/Gemini visibility. Requires BLOGBURST_API_KEY.',
    inputSchema: { type: 'object', properties: {} },
    requireAuth: true,
    call: () => apiCall('POST', '/assistant/geo-audit', {}, true),
  },
  {
    name: 'competitor_intel',
    description: 'Get latest competitor social media activity + positioning intel. Requires BLOGBURST_API_KEY.',
    inputSchema: { type: 'object', properties: {} },
    requireAuth: true,
    call: () => apiCall('GET', '/assistant/competitors', undefined, true),
  },
  {
    name: 'growth_diagnostic',
    description: 'Run a growth diagnostic on your account and get prioritized recommendations. Requires BLOGBURST_API_KEY.',
    inputSchema: { type: 'object', properties: {} },
    requireAuth: true,
    call: () => apiCall('POST', '/assistant/diagnostic', {}, true),
  },
  {
    name: 'repurpose_content',
    description: 'Turn a blog post or long-form article into platform-specific social posts. Requires BLOGBURST_API_KEY.',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Blog post or article text to repurpose.' },
        platforms: {
          type: 'array',
          items: { type: 'string' },
          default: ['twitter', 'bluesky'],
        },
      },
      required: ['content'],
    },
    requireAuth: true,
    call: (args: JsonObject) =>
      apiCall(
        'POST',
        '/repurpose',
        { content: args.content, platforms: args.platforms ?? ['twitter', 'bluesky'] },
        true,
      ),
  },
]

const server = new Server(
  {
    name: 'blogburst',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  },
)

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: tools.map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema,
  })),
}))

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params
  const tool = tools.find((t) => t.name === name)
  if (!tool) {
    return {
      content: [{ type: 'text', text: `Unknown tool: ${name}` }],
      isError: true,
    }
  }
  try {
    const result = await tool.call((args ?? {}) as JsonObject)
    return {
      content: [
        {
          type: 'text',
          text:
            typeof result === 'string' ? result : JSON.stringify(result, null, 2),
        },
      ],
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    return {
      content: [{ type: 'text', text: message }],
      isError: true,
    }
  }
})

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
  console.error('BlogBurst MCP server running on stdio.')
}

main().catch((err) => {
  console.error('Fatal:', err)
  process.exit(1)
})
