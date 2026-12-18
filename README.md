# AvanLink MCP: persistent AI memory for Claude, ChatGPT, Cursor and coding agents

[![npm](https://img.shields.io/npm/v/avanlink-mcp)](https://www.npmjs.com/package/avanlink-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.avantechno--labs%2Favanlink--mcp-7c3aed)](https://registry.modelcontextprotocol.io/v0/servers?search=avanlink)
[![Claude connector directory](https://img.shields.io/badge/Claude-connector%20directory-d97757)](https://claude.ai/directory/avanlink)
[![AvanLink MCP connector on Glama](https://glama.ai/mcp/connectors/io.github.avantechno-labs/avanlink-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.avantechno-labs/avanlink-mcp)

## Bookmark anything. Ask Claude about it later.

A shared memory for you and your AI agents. Bookmark something on your phone, then recall it through any connected agent.

**AvanLink MCP connects your AI assistants and coding agents to one shared memory**: project rules and decisions, todos, notes, bookmarks and images that last across sessions and across tools. Save something in Claude, find it in Cursor. Tell Claude Code a convention on Monday, and Thursday's session already knows it.

This repository is the free, open-source (MIT) **one-command installer** for the [AvanLink](https://www.link.avanlabs.com) MCP server.

```bash
npx avanlink-mcp install
```

It asks for your AvanLink API key, finds the AI tools on your machine, and adds AvanLink to each one. Restart your clients and the AvanLink tools are available.

---

## Contents

- [What your AI can do with AvanLink](#what-your-ai-can-do-with-avanlink)
- [Example prompts](#example-prompts)
- [Tools](#tools)
- [Try it on Glama](#try-it-on-glama)
- [Supported clients](#supported-clients)
- [Quick start](#quick-start)
- [Auto-load project memory in Claude Code](#auto-load-project-memory-in-claude-code)
- [Manual setup (without the installer)](#manual-setup-without-the-installer)
- [How it works](#how-it-works)
- [Security and privacy](#security-and-privacy)
- [Pricing](#pricing)
- [FAQ](#faq)
- [Get AvanLink](#get-avanlink)
- [Guides](#guides)

---

## What your AI can do with AvanLink

- **Project memory that lasts between sessions.** Agents save rules, conventions and decisions to a named project and read them back at the start of the next session. Writes append by default, so a new note never silently replaces old ones.
- **Todos that outlive the chat.** Plan in one tool, pick up the list in another, tick items off as they are done.
- **Save links and notes from any chat.** "Save this article to my research project" works in Claude, ChatGPT, Cursor, Codex and the rest.
- **Search by meaning.** Describe what you saved ("that article about calm mornings") instead of remembering the exact title.
- **One memory for every tool.** Claude, ChatGPT, Cursor, Gemini, Codex and other MCP clients read and write the same library.
- **A real app around it.** Everything your agents save is visible and editable in the AvanLink web dashboard, and you can add to it from the browser extension or Android app.

## Example prompts

```text
"Remember for shop-api: we use Zod for all request validation."
"Read my project memory for shop-api before you start."
"Add a todo to my shop-web project: fix the cart badge count."
"What's still open on shop-web?"
"Save this link to my Research project: https://..."
"What did I save last week about Rust async?"
"How many bookmarks did I save from YouTube this month?"
```

## Tools

The AvanLink MCP server exposes 14 tools:

| Tool | What it does |
|---|---|
| `get_project_memory` | Recall durable agent memory saved for a project |
| `set_project_memory` | Save or append durable agent memory for a project |
| `save_note` | Save or append markdown content to a project note |
| `list_todos` | List pending and completed tasks in a project |
| `complete_todo` | Mark a task as done |
| `list_reminders` | List upcoming or missed timed reminders |
| `save_bookmark` | Save a URL with tags, notes and project |
| `search_my_data` | Semantic search across all saved content |
| `query_data` | Filter bookmarks by date, tag, platform or count |
| `list_projects` | List all project folders |
| `create_project` | Create or update a project with metadata |
| `save_image` | Upload and store an image |
| `get_image` | Retrieve a previously saved image |
| `get_status` | Account status: Mudra balance, request counts, keys, project count |

## Try it on Glama

AvanLink is listed on Glama as a verified MCP connector: **[glama.ai/mcp/connectors/io.github.avantechno-labs/avanlink-mcp](https://glama.ai/mcp/connectors/io.github.avantechno-labs/avanlink-mcp)**

On the listing you can:

- browse the server's tools and check its quality score
- test the server online in your browser with [MCP Inspector](https://glama.ai/mcp/inspector)
- connect it to your client from Glama

## Supported clients

| Client | Config written by the installer |
|---|---|
| Claude Code | `~/.claude.json` |
| Claude Desktop | `claude_desktop_config.json` |
| Cursor | `~/.cursor/mcp.json` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` |
| VS Code (GitHub Copilot) | `<user>/Code/User/mcp.json` |
| Antigravity | `~/.gemini/antigravity/mcp_config.json` |
| Gemini CLI | `~/.gemini/settings.json` |
| Codex CLI | `~/.codex/config.toml` |
| OpenClaw | `~/.openclaw/openclaw.json` |
| Hermes Agent | via `hermes mcp add` |
| ChatGPT | no local config: prints the connector URL to paste into ChatGPT |

Configs are **merged, never overwritten**: existing servers and unrelated settings are kept, and any file that already existed is copied to `<file>.avanlink-bak` before the first change. Re-running updates the `avanlink` entry in place rather than duplicating it.

## Quick start

> **Using Claude.ai or Claude Desktop?** Add AvanLink from [Claude's connector directory](https://claude.ai/directory/avanlink): just sign in, no API key or install needed.

1. Create a free account at [www.link.avanlabs.com](https://www.link.avanlabs.com) and generate an API key in **Dashboard → MCP**.
2. Run the installer:

```bash
npx avanlink-mcp install                          # all clients, prompts for a key
npx avanlink-mcp install --key ak_xxx             # non-interactive
npx avanlink-mcp install --clients cursor,codex   # only these clients
npx avanlink-mcp install --hooks                  # also add the Claude Code SessionStart hook
npx avanlink-mcp list                             # supported client ids
```

3. Restart your AI tools and ask: *"What's on my todo list?"*

| Flag | Meaning |
|---|---|
| `--key` | AvanLink API key. Falls back to `$AVANLINK_API_KEY`, then an interactive prompt. |
| `--clients` | Comma-separated client ids. Default: all. |
| `--hooks` | Also install a Claude Code `SessionStart` hook (see below). |
| `--local` | Point configs at this checkout instead of `npx avanlink-mcp`. For testing a local copy. |

Re-running `install` is safe. To force the newest published version after an update, run `npx avanlink-mcp@latest install`.

**Gemini CLI extension:** `gemini extensions install https://github.com/avantechno-labs/avanlink-mcp` installs AvanLink as an extension. It asks for your API key and stores it in the system keychain.

**Antigravity plugin:** `agy plugin install https://github.com/avantechno-labs/avanlink-mcp` installs AvanLink as an Antigravity plugin (MCP server plus an AvanLink skill). Set your API key when you enable it.

**AvanLink skill:** `npx skills add avantechno-labs/avanlink-mcp` adds the AvanLink skill to Claude Code, Codex, Cursor and other agents that read `SKILL.md`. The skill tells the agent when to load and save project memory, which tool to use, and what never to do. It needs the AvanLink MCP server installed (above). The same file ships in the npm package at `skills/avanlink/SKILL.md`.

## Auto-load project memory in Claude Code

`install --hooks` merges a `SessionStart` hook into `~/.claude/settings.json` (existing hooks preserved, `.avanlink-bak` backup taken once). At the start of every Claude Code session, the hook runs:

```bash
npx -y avanlink-mcp context
```

`context` fetches AvanLink's **project memory** for the current folder and prints it, which Claude Code adds to the session context. Every session starts already knowing the project's conventions and earlier decisions, with no prompt needed.

The project a folder maps to is stored in a local `.avanlink` file (`{"project": "<name>"}`), created the first time a session runs there. Pass `--project <name>` to set it explicitly. Several folders can share the same AvanLink project.

## Manual setup (without the installer)

AvanLink is a hosted remote MCP server:

- **URL:** `https://www.link.avanlabs.com/api/mcp`
- **Auth header:** `x-api-key: YOUR_API_KEY`

Claude Code:

```bash
claude mcp add --transport http avanlink https://www.link.avanlabs.com/api/mcp --header "x-api-key:YOUR_API_KEY"
```

Step-by-step guides for every client (including claude.ai and ChatGPT connectors) are at [www.link.avanlabs.com/mcp](https://www.link.avanlabs.com/mcp).

## How it works

Client support for remote MCP servers and their config formats still varies, so the installer configures every client with the same stdio entry pointing at this package's own bridge:

```bash
npx -y avanlink-mcp serve
```

`serve` reads newline-delimited JSON-RPC on stdin, forwards each message to `https://www.link.avanlabs.com/api/mcp` with your key in the `x-api-key` header, and writes responses back to stdout. You do not run `serve` yourself; the client starts it.

## Security and privacy

- Your API key is stored in each client's config `env` block. It is never put in a URL for file-based clients.
- Config files are backed up before the first change, and only the `avanlink` entry is touched.
- Your AI calls AvanLink only when a request needs it, and only from clients you connected.
- This installer is MIT-licensed and small enough to read in a few minutes: see [`src/`](./src).
- AvanLink's data handling is described in its [privacy policy](https://www.link.avanlabs.com/privacy).

## Pricing

The installer is free and open source. AvanLink itself is freemium: the **Free plan** includes bookmarks, notes, todos, projects and MCP access. **Pro** raises limits and is a one-time payment for a fixed period, with no auto-renewal. See [pricing](https://www.link.avanlabs.com/pricing).

## FAQ

**How do I give Claude Code a memory that lasts between sessions?**
Run `npx avanlink-mcp install --clients claude-code --hooks`. Claude Code can then save rules and decisions with `set_project_memory`, and the session-start hook loads that project memory into every new session.

**Does this replace CLAUDE.md or Cursor rules?**
No. Keep repository rules there. AvanLink is for memory that does not belong in a commit: evolving decisions, personal todos, research links, and context you want in other AI tools too.

**Can Cursor, Claude and ChatGPT share the same memory?**
Yes. All connected clients read and write the same AvanLink library, organised by project.

**Is AvanLink an MCP server for bookmarks?**
Yes. Agents can save bookmarks with tags and notes (`save_bookmark`), search them by meaning (`search_my_data`), and filter them by date, tag or platform (`query_data`).

**Will installing overwrite my existing MCP servers?**
No. Configs are merged, existing servers are kept, and a `.avanlink-bak` backup is made before the first change.

**Is it free?**
The installer is free (MIT). AvanLink has a Free plan with MCP access; Pro raises limits.

**Which transport does the server use?**
The hosted server is remote (HTTP + SSE). The installer uses a local stdio bridge (`avanlink-mcp serve`) so it works the same way in every client.

## Get AvanLink

| | |
|---|---|
| 🌐 Web app | [www.link.avanlabs.com](https://www.link.avanlabs.com) |
| 🔌 MCP setup guide | [www.link.avanlabs.com/mcp](https://www.link.avanlabs.com/mcp) |
| 🦊 Firefox add-on | [AvanLink — AI Bookmarks & Memory](https://addons.mozilla.org/en-US/firefox/addon/avanlink-ai-bookmarks-memory/) |
| 🌍 Chrome / Edge / Brave extension | [download from www.link.avanlabs.com/download](https://www.link.avanlabs.com/download) (Chrome Web Store listing coming soon) |
| 📱 Mobile app | in closed testing |
| 🍎 iOS app | coming soon |
| 🔒 Privacy policy | [www.link.avanlabs.com/privacy](https://www.link.avanlabs.com/privacy) |

## Guides

- [Claude Code memory that lasts between sessions](https://www.link.avanlabs.com/claude-code-memory)
- [Cursor memory across chats and tools](https://www.link.avanlabs.com/cursor-memory)
- [Claude memory for links, notes and todos](https://www.link.avanlabs.com/claude-memory)
- [ChatGPT memory for links, notes and todos](https://www.link.avanlabs.com/chatgpt-memory)
- [MCP server for bookmarks](https://www.link.avanlabs.com/mcp-server-for-bookmarks)
- [A Mem0 alternative, compared fairly](https://www.link.avanlabs.com/mem0-alternative)

## Environment

| Variable | Purpose |
|---|---|
| `AVANLINK_API_KEY` | API key, used by both `install` and `serve`. |
| `AVANLINK_BASE_URL` | Override the AvanLink origin (local dev / self-host). |

## Development

Published on npm as [`avanlink-mcp`](https://www.npmjs.com/package/avanlink-mcp). To test a local checkout:

```bash
node src/index.js install --local --clients cursor
```

## License

MIT — see [LICENSE](./LICENSE). Covers this installer only; AvanLink the product has its own terms and [privacy policy](https://www.link.avanlabs.com/privacy).
