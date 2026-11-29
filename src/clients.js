import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { API_KEY_ENV, SERVER_NAME, SSE_URL } from './constants.js'
import { backupOnce, readJsonIfExists, readTextIfExists, writeJson, writeText } from './fsutil.js'

const HOME = os.homedir()
const APPDATA = process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming')
const SELF = path.resolve(fileURLToPath(import.meta.url), '..', 'index.js')

function byPlatform({ win32, darwin, linux }) {
  if (process.platform === 'win32') return win32
  if (process.platform === 'darwin') return darwin
  return linux
}

/**
 * Every file-based client gets the same stdio entry: it spawns this package's own
 * `serve` bridge, which forwards JSON-RPC to AvanLink's remote endpoint. Uniform
 * across clients on purpose — remote-URL support and its schema still vary per client,
 * stdio does not.
 */
function stdioEntry(apiKey, { local }) {
  const launcher = local
    ? { command: process.execPath, args: [SELF, 'serve'] }
    : { command: 'npx', args: ['-y', 'avanlink-mcp', 'serve'] }
  return { ...launcher, env: { [API_KEY_ENV]: apiKey } }
}

function jsonClient({ id, label, configPath, serversKey = 'mcpServers' }) {
  return {
    id,
    label,
    kind: 'file',
    configPath,
    apply(apiKey, opts) {
      const target = configPath()
      const config = readJsonIfExists(target)
      if (!config[serversKey] || typeof config[serversKey] !== 'object') config[serversKey] = {}
      const existed = Boolean(config[serversKey][SERVER_NAME])
      config[serversKey][SERVER_NAME] = stdioEntry(apiKey, opts)
      backupOnce(target)
      writeJson(target, config)
      return { path: target, action: existed ? 'updated' : 'added' }
    },
  }
}

export const CLIENTS = [
  jsonClient({
    id: 'claude-desktop',
    label: 'Claude Desktop',
    configPath: () =>
      byPlatform({
        win32: path.join(APPDATA, 'Claude', 'claude_desktop_config.json'),
        darwin: path.join(HOME, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json'),
        linux: path.join(HOME, '.config', 'Claude', 'claude_desktop_config.json'),
      }),
  }),

  jsonClient({
    id: 'claude-code',
    label: 'Claude Code',
    configPath: () => path.join(HOME, '.claude.json'),
  }),

  jsonClient({
    id: 'cursor',
    label: 'Cursor',
    configPath: () => path.join(HOME, '.cursor', 'mcp.json'),
  }),

  jsonClient({
    id: 'windsurf',
    label: 'Windsurf',
    configPath: () => path.join(HOME, '.codeium', 'windsurf', 'mcp_config.json'),
  }),

  jsonClient({
    id: 'vscode',
    label: 'VS Code (Copilot)',
    serversKey: 'servers',
    configPath: () =>
      byPlatform({
        win32: path.join(APPDATA, 'Code', 'User', 'mcp.json'),
        darwin: path.join(HOME, 'Library', 'Application Support', 'Code', 'User', 'mcp.json'),
        linux: path.join(HOME, '.config', 'Code', 'User', 'mcp.json'),
      }),
  }),

  jsonClient({
    id: 'antigravity',
    label: 'Antigravity',
    configPath: () => path.join(HOME, '.gemini', 'antigravity', 'mcp_config.json'),
  }),

  jsonClient({
    id: 'gemini-cli',
    label: 'Gemini CLI',
    configPath: () => path.join(HOME, '.gemini', 'settings.json'),
  }),

  jsonClient({
    id: 'openclaw',
    label: 'OpenClaw',
    configPath: () => path.join(HOME, '.openclaw', 'openclaw.json'),
  }),

  {
    id: 'codex',
    label: 'Codex CLI',
    kind: 'file',
    configPath: () => path.join(HOME, '.codex', 'config.toml'),
    apply(apiKey, opts) {
      const target = path.join(HOME, '.codex', 'config.toml')
      const existing = readTextIfExists(target) ?? ''
      const entry = stdioEntry(apiKey, opts)
      const block = [
        `[mcp_servers.${SERVER_NAME}]`,
        `command = ${JSON.stringify(entry.command)}`,
        `args = [${entry.args.map(a => JSON.stringify(a)).join(', ')}]`,
        ``,
        `[mcp_servers.${SERVER_NAME}.env]`,
        `${API_KEY_ENV} = ${JSON.stringify(apiKey)}`,
        ``,
      ].join('\n')

      // Replace an existing avanlink block (its own table plus its .env sub-table) rather
      // than appending a duplicate — TOML keeps the last definition but duplicates confuse
      // anyone reading the file later.
      const blockRe = new RegExp(
        `(^|\\n)\\[mcp_servers\\.${SERVER_NAME}\\][\\s\\S]*?(?=\\n\\[(?!mcp_servers\\.${SERVER_NAME}[.\\]])|$)`,
      )
      const existed = blockRe.test(existing)
      const next = existed
        ? existing.replace(blockRe, `\n${block}`)
        : `${existing.trimEnd()}${existing.trim() ? '\n\n' : ''}${block}`

      backupOnce(target)
      writeText(target, next)
      return { path: target, action: existed ? 'updated' : 'added' }
    },
  },

  {
    id: 'hermes',
    label: 'Hermes Agent',
    kind: 'command',
    // ~/.hermes/config.yaml is YAML; editing it blind risks mangling the user's file,
    // and Hermes ships a first-party `hermes mcp add` for exactly this.
    command: (apiKey, opts) => {
      const entry = stdioEntry(apiKey, opts)
      return [
        'hermes', 'mcp', 'add', SERVER_NAME,
        '--command', entry.command,
        '--args', entry.args.join(' '),
        '--env', `${API_KEY_ENV}=${apiKey}`,
      ]
    },
  },

  {
    id: 'chatgpt',
    label: 'ChatGPT (web connector)',
    kind: 'manual',
    // No local config file exists — connectors are registered in the ChatGPT UI.
    instructions: apiKey => [
      'ChatGPT has no local config file. Register it once in the UI:',
      '  1. Settings > Connectors > Create / New connector',
      `  2. Server URL: ${SSE_URL}?apiKey=${apiKey}`,
      '  3. Authentication: "No Auth" (the key travels in the URL)',
    ].join('\n'),
  },
]

export const CLIENT_IDS = CLIENTS.map(c => c.id)

export function resolveClients(requested) {
  if (!requested || requested.length === 0) return CLIENTS
  const unknown = requested.filter(id => !CLIENT_IDS.includes(id))
  if (unknown.length > 0) {
    throw new Error(`Unknown client(s): ${unknown.join(', ')}\nSupported: ${CLIENT_IDS.join(', ')}`)
  }
  return CLIENTS.filter(c => requested.includes(c.id))
}
