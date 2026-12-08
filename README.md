# AvanLink MCP

**[AvanLink](https://www.link.avanlabs.com)** is your AI-native memory layer — bookmarks, notes, todos, and project context that follow you across every AI coding agent and every browser tab. This package is the one-command installer that connects AvanLink's MCP server to your AI coding agents.

```bash
npx avanlink-mcp install
```

With no `--key`, it prints a link to grab an AvanLink API key, waits for you to paste it, then writes the server entry into every client config it finds. Restart your clients and the AvanLink tools are available.

## Get AvanLink

| | |
|---|---|
| 🌐 Web app | [www.link.avanlabs.com](https://www.link.avanlabs.com) |
| 🦊 Firefox add-on | [AvanLink — AI Bookmarks & Memory](https://addons.mozilla.org/en-US/firefox/addon/avanlink-ai-bookmarks-memory/) |
| 🌍 Chrome extension | coming soon |
| 📱 Mobile app | in closed testing |
| 🍎 iOS app | coming soon |
| 🔒 Privacy policy | [www.link.avanlabs.com/privacy](https://www.link.avanlabs.com/privacy) |

This installer (`avanlink-mcp`) is free and open source (MIT). AvanLink itself is a separate freemium product — see the links above for pricing and privacy details.

## Usage

```bash
npx avanlink-mcp install                          # all clients, prompts for a key
npx avanlink-mcp install --key ak_xxx             # non-interactive
npx avanlink-mcp install --clients cursor,codex   # only these
npx avanlink-mcp install --hooks                  # also add the Claude Code SessionStart hook
npx avanlink-mcp list                             # supported client ids
```

| Flag | Meaning |
|---|---|
| `--key` | AvanLink API key. Falls back to `$AVANLINK_API_KEY`, then an interactive prompt. |
| `--clients` | Comma-separated client ids. Default: all. |
| `--hooks` | Also install a Claude Code `SessionStart` hook (see below). |
| `--local` | Point configs at this checkout instead of `npx avanlink-mcp`. For testing before the package is on npm. |

Re-running `install` is safe: entries are updated in place, never duplicated. To force the newest published version after an update, run `npx avanlink-mcp@latest install`.

## Claude Code hooks (optional)

`install --hooks` merges a `SessionStart` hook into `~/.claude/settings.json` (existing hooks preserved, `.avanlink-bak` backup taken once). At the start of every Claude Code session, the hook runs:

```bash
npx -y avanlink-mcp context
```

`context` fetches AvanLink's **project memory** for the current folder and prints it, which Claude Code injects into the session context — so every session starts already knowing the project's conventions and prior decisions.

The project a folder maps to is tracked in a local `.avanlink` file (`{"project": "<name>"}`), created the first time a session runs here — pass `--project <name>` to set it explicitly instead. Multiple folders can share the same AvanLink project.

## Supported clients

| Client | Config written |
|---|---|
| Claude Desktop | `claude_desktop_config.json` |
| Claude Code | `~/.claude.json` |
| Cursor | `~/.cursor/mcp.json` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` |
| VS Code (Copilot) | `<user>/Code/User/mcp.json` |
| Antigravity | `~/.gemini/antigravity/mcp_config.json` |
| Gemini CLI | `~/.gemini/settings.json` |
| OpenClaw | `~/.openclaw/openclaw.json` |
| Codex CLI | `~/.codex/config.toml` |
| Hermes Agent | via `hermes mcp add` |
| ChatGPT | no local config — prints the connector URL to paste into the UI |

Configs are **merged**, never overwritten: existing servers and unrelated settings are preserved, and any file that already existed is copied to `<file>.avanlink-bak` before the first change. Re-running updates the `avanlink` entry in place rather than duplicating it.

## How it works

AvanLink's MCP server is remote (HTTP + SSE), but client support for remote servers and their config schemas still vary. So every client is configured with the same stdio entry pointing at this package's own bridge:

```
npx -y avanlink-mcp serve
```

`serve` reads newline-delimited JSON-RPC on stdin, forwards each message to `https://www.link.avanlabs.com/api/mcp` with your key in the `x-api-key` header, and writes responses back to stdout. The key lives in the client's config `env` block — it is never placed in a URL for file-based clients.

You do not run `serve` yourself; the client spawns it.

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
