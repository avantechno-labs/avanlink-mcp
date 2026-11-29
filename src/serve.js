import readline from 'node:readline'
import { API_KEY_ENV, RPC_URL } from './constants.js'

/**
 * Minimal stdio<->HTTP MCP bridge.
 *
 * Clients speak newline-delimited JSON-RPC over stdio; AvanLink's server speaks
 * JSON-RPC over a single HTTP POST endpoint authenticated with x-api-key. This
 * forwards each request and writes the response back. Notifications (no `id`)
 * get no reply, per the JSON-RPC spec.
 */
export async function serve({ apiKey }) {
  const key = apiKey || process.env[API_KEY_ENV]
  if (!key) {
    process.stderr.write(`[avanlink] missing API key — set ${API_KEY_ENV} or pass --key\n`)
    process.exit(1)
  }

  const send = payload => process.stdout.write(`${JSON.stringify(payload)}\n`)

  const rl = readline.createInterface({ input: process.stdin })

  for await (const line of rl) {
    const trimmed = line.trim()
    if (!trimmed) continue

    let message
    try {
      message = JSON.parse(trimmed)
    } catch {
      process.stderr.write('[avanlink] dropped unparseable stdin line\n')
      continue
    }

    const isNotification = message.id === undefined || message.id === null

    try {
      const res = await fetch(RPC_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key },
        body: JSON.stringify(message),
      })

      const text = await res.text()
      if (isNotification) continue

      if (!text) {
        send({ jsonrpc: '2.0', id: message.id, error: { code: -32603, message: `Empty response (HTTP ${res.status})` } })
        continue
      }

      try {
        send(JSON.parse(text))
      } catch {
        send({ jsonrpc: '2.0', id: message.id, error: { code: -32603, message: `Non-JSON response (HTTP ${res.status})` } })
      }
    } catch (err) {
      if (isNotification) continue
      send({ jsonrpc: '2.0', id: message.id, error: { code: -32603, message: `Transport error: ${err.message}` } })
    }
  }
}
