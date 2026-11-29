import { API_KEY_ENV, RPC_URL } from './constants.js'
import { folderDefault, resolveProjectName } from './project.js'

/**
 * SessionStart hook payload: fetches the AvanLink project memory for the current
 * working directory's project and prints it to stdout, which Claude Code injects
 * into the session context. Every failure path exits 0 with empty stdout — a
 * broken or unreachable backend must never break the user's session start.
 *
 * If no project name is resolved yet (no --project, no .avanlink), this hook can't
 * prompt interactively — it has no TTY. Instead it prints an instruction for the
 * assistant reading this context to ask the user directly and persist the answer,
 * then skips the memory fetch this one time.
 */
export async function runContext({ apiKey, project }) {
  const key = apiKey || process.env[API_KEY_ENV]
  if (!key) {
    process.stderr.write(`[avanlink] no API key — set ${API_KEY_ENV} or pass --key\n`)
    return
  }

  const projectName = resolveProjectName({ explicit: project })
  if (!projectName) {
    const def = folderDefault()
    process.stdout.write(
      [
        `[avanlink] No AvanLink project is set for this folder yet.`,
        `Check with the user what AvanLink project name to use here (default: "${def}") before doing`,
        `anything else this session. Do not assume the default without asking. Once they confirm,`,
        `save their answer by writing {"project": "<name>"} to a .avanlink file in the current`,
        `directory, then you may call get_project_memory for that project yourself if useful.`,
        '',
      ].join('\n'),
    )
    return
  }

  let response
  try {
    const res = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'get_project_memory', arguments: { project_name: projectName } },
      }),
      signal: AbortSignal.timeout(10_000),
    })
    response = await res.json()
  } catch (err) {
    process.stderr.write(`[avanlink] context fetch failed: ${err.message}\n`)
    return
  }

  const memory = extractResult(response)
  if (!memory?.found || !memory.content) return

  process.stdout.write(
    [
      `AvanLink project memory for "${memory.project_name || projectName}"` +
        (memory.updated_at ? ` (last updated ${memory.updated_at})` : '') + ':',
      '',
      memory.content,
      '',
      `[avanlink] The entries above are durable memory for this project, carried over from`,
      `past sessions — treat them as established context (standing decisions, conventions,`,
      `prior progress) rather than re-deriving them. If real progress is made this session,`,
      `call set_project_memory yourself ONCE, when the session is clearly wrapping up, with`,
      `a short, specific summary of what was done or decided as a whole (append mode) — not`,
      `after every turn, and not a running log. There is no shutdown hook doing this for you.`,
      '',
    ].join('\n'),
  )
}

/** Tool output arrives either as structuredContent or as JSON text in content[0]. */
function extractResult(response) {
  const result = response?.result
  if (!result) return null
  if (result.structuredContent) return result.structuredContent
  const text = result.content?.find(c => c.type === 'text')?.text
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    // Plain-text memory rather than JSON — surface it as-is.
    return { found: true, content: text }
  }
}
