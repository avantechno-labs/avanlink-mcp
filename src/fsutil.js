import fs from 'node:fs'
import path from 'node:path'

export function readTextIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8')
  } catch (err) {
    if (err.code === 'ENOENT') return null
    throw err
  }
}

export function readJsonIfExists(filePath) {
  const raw = readTextIfExists(filePath)
  if (raw === null) return {}
  const trimmed = raw.trim()
  if (!trimmed) return {}
  // A malformed config is the user's file, not ours — refuse rather than clobber it.
  return JSON.parse(trimmed)
}

/** Keeps one .bak per file so a bad merge is always recoverable by hand. */
export function backupOnce(filePath) {
  if (!fs.existsSync(filePath)) return null
  const backupPath = `${filePath}.avanlink-bak`
  if (!fs.existsSync(backupPath)) fs.copyFileSync(filePath, backupPath)
  return backupPath
}

export function writeText(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, contents, 'utf8')
}

export function writeJson(filePath, value) {
  writeText(filePath, `${JSON.stringify(value, null, 2)}\n`)
}
