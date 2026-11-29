#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import readline from 'node:readline/promises'
import { CLIENT_IDS, resolveClients } from './clients.js'
import { API_KEY_ENV, KEYS_PAGE_URL, SERVER_NAME } from './constants.js'
import { runContext } from './context.js'
import { installClaudeHooks } from './hooks.js'
import { serve } from './serve.js'

function parseArgs(argv) {
  const args = { _: [], flags: {} }
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (token.startsWith('--')) {
      const name = token.slice(2)
      const next = argv[i + 1]
      if (next === undefined || next.startsWith('--')) {
        args.flags[name] = true
      } else {
        args.flags[name] = next
        i++
      }
    } else {
      args._.push(token)
    }
  }
  return args
}

async function promptForKey() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

  console.log(`\nAn AvanLink API key is needed. Get one at: ${KEYS_PAGE_URL}`)
  const answer = (await rl.question('API key: ')).trim()
  rl.close()
  return answer
}

function runInstall(clients, apiKey, opts) {
  const results = []

  for (const client of clients) {
    try {
      if (client.kind === 'manual') {
        results.push({ client, status: 'manual', detail: client.instructions(apiKey) })
        continue
      }

      if (client.kind === 'command') {
        const [cmd, ...cmdArgs] = client.command(apiKey, opts)
        // Windows resolves CLI shims as .cmd, which spawnSync won't find under the bare name.
        // Retrying the explicit .cmd avoids passing shell:true (which would not escape the key).
        let run = spawnSync(cmd, cmdArgs, { stdio: 'ignore' })
        if (run.error?.code === 'ENOENT' && process.platform === 'win32') {
          run = spawnSync(`${cmd}.cmd`, cmdArgs, { stdio: 'ignore' })
        }
        if (run.error || run.status !== 0) {
          results.push({ client, status: 'skipped', detail: `\`${cmd}\` not available or failed — install it, then re-run with --clients ${client.id}` })
        } else {
          results.push({ client, status: 'ok', detail: `via \`${cmd} mcp add\`` })
        }
        continue
      }

      const { path: target, action } = client.apply(apiKey, opts)
      results.push({ client, status: 'ok', detail: `${action} in ${target}` })
    } catch (err) {
      results.push({ client, status: 'failed', detail: err.message })
    }
  }

  return results
}

function printResults(results) {
  const symbol = { ok: '✓', skipped: '–', failed: '✗', manual: 'i' }
  console.log(`\nInstalled AvanLink MCP server as "${SERVER_NAME}":\n`)

  for (const { client, status, detail } of results) {
    if (status === 'manual') {
      console.log(`  ${symbol[status]} ${client.label}`)
      console.log(detail.split('\n').map(l => `      ${l}`).join('\n'))
    } else {
      console.log(`  ${symbol[status]} ${client.label} — ${detail}`)
    }
  }

  const changed = results.filter(r => r.status === 'ok')
  if (changed.length > 0) {
    console.log('\nRestart the affected clients to pick up the new server.')
  }
  console.log('Existing config files were backed up alongside as *.avanlink-bak.\n')
}

const HELP = `
avanlink-mcp — install the AvanLink MCP server into your AI coding agents

Usage:
  npx avanlink-mcp install [--key <API_KEY>] [--clients <a,b,c>] [--hooks] [--local]
  npx avanlink-mcp serve   [--key <API_KEY>]
  npx avanlink-mcp context [--key <API_KEY>] [--project <name>]
  npx avanlink-mcp list

Commands:
  install   Write the AvanLink server entry into each client's MCP config.
  serve     Run the stdio<->HTTP bridge. Clients invoke this; you normally don't.
  context   Print the AvanLink project memory for the current directory.
            Used by the Claude Code SessionStart hook; you normally don't run it.
  list      Print the supported client ids.

Options:
  --key      AvanLink API key. Omitted: opens the dashboard and prompts for it.
             Falls back to $${API_KEY_ENV}.
  --clients  Comma-separated client ids. Omitted: all supported clients.
  --hooks    Also add a Claude Code SessionStart hook that injects the current
             project's AvanLink memory at the start of every session.
  --project  (context only) Project name to use, saved to .avanlink for reuse.
             Default: current folder name.
  --local    Point configs at this checkout via an absolute path instead of npx.
             Use before the package is published to npm.

Project name (.avanlink):
  Each folder's AvanLink project name is read from a .avanlink JSON file
  ({"project": "<name>"}) in the current directory, if one exists. If not, the
  SessionStart hook can't prompt (hooks have no TTY) — it instead asks Claude,
  via the injected context, to ask you directly and save the answer to
  .avanlink, which every later session then reuses. Multiple folders may share
  the same project name.

Saving progress:
  There is no shutdown hook. A real per-session summary — one entry, written
  once, when the session is clearly wrapping up — is saved by the assistant
  itself calling the AvanLink set_project_memory tool directly, as instructed
  in the context the SessionStart hook injects.

Supported clients:
  ${CLIENT_IDS.join(', ')}
`

async function main() {
  const { _: positional, flags } = parseArgs(process.argv.slice(2))
  const command = positional[0] || 'install'

  if (flags.help || command === 'help') {
    console.log(HELP)
    return
  }

  if (command === 'list') {
    console.log(CLIENT_IDS.join('\n'))
    return
  }

  if (command === 'serve') {
    await serve({ apiKey: typeof flags.key === 'string' ? flags.key : undefined })
    return
  }

  if (command === 'context') {
    await runContext({
      apiKey: typeof flags.key === 'string' ? flags.key : undefined,
      project: typeof flags.project === 'string' ? flags.project : undefined,
    })
    return
  }

  if (command !== 'install') {
    console.error(`Unknown command: ${command}`)
    console.log(HELP)
    process.exitCode = 1
    return
  }

  const requested = typeof flags.clients === 'string'
    ? flags.clients.split(',').map(s => s.trim()).filter(Boolean)
    : null

  let clients
  try {
    clients = resolveClients(requested)
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
    return
  }

  let apiKey = typeof flags.key === 'string' ? flags.key : process.env[API_KEY_ENV]
  if (!apiKey) apiKey = await promptForKey()

  if (!apiKey) {
    console.error('No API key provided — nothing was changed.')
    process.exitCode = 1
    return
  }

  printResults(runInstall(clients, apiKey, { local: Boolean(flags.local) }))

  if (flags.hooks) {
    try {
      const { path: target, action } = installClaudeHooks(apiKey, { local: Boolean(flags.local) })
      console.log(`  ✓ Claude Code SessionStart hook — ${action} in ${target}\n`)
    } catch (err) {
      console.log(`  ✗ Claude Code SessionStart hook — ${err.message}\n`)
    }
  }
}

main().catch(err => {
  console.error(err)
  process.exitCode = 1
})
