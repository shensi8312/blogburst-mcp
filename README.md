# BlogBurst MCP Server

An MCP (Model Context Protocol) server that turns any compatible AI client — Claude Desktop, Cursor, Windsurf, Claude Code, etc. — into an autonomous social media operator.

**BlogBurst** writes, posts, replies, and engages on Twitter, Bluesky, Telegram, and Discord — doing the same tactical job as a $500-1,500/month freelance social media manager for $29-99/month. This MCP server lets your AI drive it.

## What it does

14 tools, split into two tiers.

**Public tools (no BlogBurst account needed)** — try before signing up:

- `generate_sample_posts` — multi-platform posts from a topic (5/hour/IP)
- `brand_audit` — AI search visibility score with specific fixes (3/day/IP)
- `free_tool_generate` — single post / 7-day calendar / hashtag list (3/day/IP)

**Authenticated tools (need `BLOGBURST_API_KEY`)** — run the full product:

- `agent_chat` — natural-language agent: "Turn on auto-pilot, 2 posts/day"
- `get_autopilot` / `set_autopilot` — configure autonomous posting
- `get_analytics` — performance overview
- `get_daily_report` — today's activity (posts, replies, engagement)
- `get_trending_topics` — HN / Reddit / Google Trends in your niche
- `seo_audit` / `geo_audit` — SEO and AI-search audits
- `competitor_intel` — competitor social media activity
- `growth_diagnostic` — prioritized growth recommendations
- `repurpose_content` — blog post → platform-native social posts

## Installation

### Via npm (recommended)

```bash
npm install -g @blogburst/mcp-server
```

### Via Smithery

```bash
npx @smithery/cli install @blogburst/mcp-server --client claude
```

### From source

```bash
git clone https://github.com/shensi8312/blogburst-mcp
cd blogburst-mcp
npm install
npm run build
```

## Configuration

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "blogburst": {
      "command": "npx",
      "args": ["-y", "@blogburst/mcp-server"],
      "env": {
        "BLOGBURST_API_KEY": "your-api-key-or-leave-empty-for-public-only"
      }
    }
  }
}
```

### Cursor / Windsurf / other MCP clients

Point them at the `blogburst-mcp-server` binary. Set `BLOGBURST_API_KEY` in the env for authenticated tools; omit it to use only the public tools.

## Getting an API key

1. Sign up at [blogburst.ai](https://blogburst.ai) (7-day Pro trial, no credit card)
2. Dashboard → API Keys → create
3. `export BLOGBURST_API_KEY="your-key"`

## Example prompts

**Without a key (public tools only):**

```
Generate 3 tweets and 2 Bluesky posts for a CLI tool that converts JSON to YAML
```
```
Run a brand audit for stripe.com — what's their AI search visibility score?
```

**With a key:**

```
Turn on auto-pilot, 2 posts per day on Twitter and Bluesky
```
```
How did my posts perform this week?
```
```
Repurpose this blog post into a Twitter thread: <paste content>
```

## Rate limits

Public tools are IP-rate-limited at the API layer (see tool descriptions). Authenticated tools are limited by your BlogBurst plan.

## Links

- Website: [blogburst.ai](https://blogburst.ai)
- REST API docs: [api.blogburst.ai/docs](https://api.blogburst.ai/docs)
- Also available as an OpenClaw skill: [`npx clawhub install blogburst`](https://github.com/shensi8312/blogburst-openclaw-skill)
- Also available as a Claude Code skill: [shensi8312/blogburst-claude-skill](https://github.com/shensi8312/blogburst-claude-skill)

## License

MIT
