import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { backupOnce, readJsonIfExists, writeJson } from './fsutil.js'

const HOME = os.homedir()
const SELF = path.resolve(fileURLToPath(import.meta.url), '..', 'index.js')
const SETTINGS_PATH = path.join(HOME, '.claude', 'settings.json')

/** Marker used to find our own hook group on re-runs so it is updated, not duplicated. */
const HOOK_MARKER = 'avanlink'

function upsertHookGroup(config, event, subcommand, command, timeout) {
  if (!Array.isArray(config.hooks[event])) config.hooks[event] = []

  const group = {
    hooks: [{ type: 'command', command, timeout }],
  }

  const isOurs = g =>
    Array.isArray(g?.hooks) &&
    g.hooks.some(h => typeof h?.command === 'string' && h.command.includes(HOOK_MARKER) && h.command.includes(` ${subcommand}`))

  const existingIndex = config.hooks[event].findIndex(isOurs)
  const existed = existingIndex !== -1
  if (existed) {
    config.hooks[event][existingIndex] = group
  } else {
    config.hooks[event].push(group)
  }
  return existed
}

/**
 * Adds a SessionStart hook to Claude Code's ~/.claude/settings.json that runs
 * `avanlink-mcp context`, injecting the project's AvanLink memory (or, if no
 * project is resolved yet, an instruction for the assistant to ask the user and
 * save `.avanlink`) at the start of every session. Merge-only: existing hooks and
 * unrelated settings are preserved; our group is replaced in place when re-run.
 *
 * Does not touch SessionEnd at all — never adds it, and never removes anything
 * there either, even a group this installer wrote in a previous version. Cleaning
 * up old entries is a one-time manual job, not something install should do.
 *
 * The key is embedded in the command because hooks run with the user's shell
 * environment, not the MCP server's env block — same exposure level as the key
 * already stored in the MCP configs this installer writes.
 */
export function installClaudeHooks(apiKey, { local } = {}) {
  const commandFor = subcommand =>
    local
      ? `node "${SELF}" ${subcommand} --key ${apiKey}`
      : `npx -y avanlink-mcp ${subcommand} --key ${apiKey}`

  const config = readJsonIfExists(SETTINGS_PATH)
  if (!config.hooks || typeof config.hooks !== 'object') config.hooks = {}

  const startExisted = upsertHookGroup(config, 'SessionStart', 'context', commandFor('context'), 20)

  backupOnce(SETTINGS_PATH)
  writeJson(SETTINGS_PATH, config)
  return {
    path: SETTINGS_PATH,
    action: startExisted ? 'updated' : 'added',
  }
}
