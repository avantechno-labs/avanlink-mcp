import fs from 'node:fs'
import path from 'node:path'

const PROJECT_FILE = '.avanlink'

function filePath() {
  return path.join(process.cwd(), PROJECT_FILE)
}

function readProjectFile() {
  try {
    const raw = fs.readFileSync(filePath(), 'utf8')
    const data = JSON.parse(raw)
    return typeof data.project === 'string' && data.project ? data.project : null
  } catch {
    return null
  }
}

export function writeProjectFile(project) {
  try {
    fs.writeFileSync(filePath(), JSON.stringify({ project }, null, 2) + '\n')
  } catch {
    // Best-effort — a failed write just means resolution falls back to the folder
    // name again next time, never a crash on a hook's critical path.
  }
}

/** The folder-name default used when no `.avanlink` exists yet and none was given explicitly. */
export function folderDefault() {
  return path.basename(process.cwd())
}

/**
 * Resolves the AvanLink project name for the current folder from `.avanlink`
 * (JSON: { "project": "<name>" }), the source of truth once it exists — multiple
 * folders may point at the same project name, that's fine. `explicit` (from --project)
 * always wins and is persisted. Returns null if nothing is resolved yet: hooks run
 * headless with no TTY, so this deliberately does not prompt — callers that can
 * still act on an unresolved name (see context.js) fall back to folderDefault().
 */
export function resolveProjectName({ explicit } = {}) {
  if (explicit) {
    writeProjectFile(explicit)
    return explicit
  }
  return readProjectFile()
}
