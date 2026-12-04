#!/usr/bin/env node
/**
 * Zero-dependency MCP (stdio JSON-RPC 2.0) server bundled with the Oh My Slim Orca plugin.
 * Ports core capabilities from oh-my-opencode-slim:
 *   1. smartfetch: URL normalization, llms.txt probing, HTML-to-Markdown cleanup, and TTL disk/memory caching.
 *   2. slim_codemap_scan: fast read-only directory structure & module summary scanner for Codemap workflows.
 */

import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import readline from 'node:readline'

const SERVER_INFO = {
  name: 'slim-tools',
  version: '0.1.0',
}

const PROTOCOL_VERSION = '2024-11-05'
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024
const DEFAULT_TIMEOUT_MS = 20_000
const MAX_TIMEOUT_MS = 120_000
const CACHE_TTL_MS = 10 * 60 * 1000
const CACHE_DIR = path.join(os.tmpdir(), 'orca-slim-smartfetch-cache')

const DOCS_HOST_PREFIXES = ['docs.', 'developer.', 'developers.', 'devdocs.', 'api.', 'learn.', 'guide.']
const DOCS_HOST_SUFFIXES = ['.readthedocs.io', '.github.io', '.mintlify.app', '.gitbook.io']

const memoryCache = new Map()

function normalizeUrl(input) {
  const parsed = new URL(input)
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`)
  }
  let fallbackUrl
  if (parsed.protocol === 'http:') {
    fallbackUrl = parsed.toString()
    parsed.protocol = 'https:'
  }
  parsed.hash = ''
  if (fallbackUrl) {
    const fb = new URL(fallbackUrl)
    fb.hash = ''
    fallbackUrl = fb.toString()
  }
  return { url: parsed.toString(), fallbackUrl }
}

function isDocsLikeUrl(url) {
  const host = url.hostname.toLowerCase()
  return (
    DOCS_HOST_SUFFIXES.some((s) => host.endsWith(s)) ||
    DOCS_HOST_PREFIXES.some((p) => host.startsWith(p))
  )
}

function isChallengePage(status, headers, bodyText) {
  const server = (headers.get('server') || '').toLowerCase()
  const cfMitigated = (headers.get('cf-mitigated') || '').toLowerCase()
  if (cfMitigated === 'challenge') return true
  if ((status === 403 || status === 503) && server.includes('cloudflare')) {
    return /just a moment|cf-browser-verification|turnstile|verify you are human/i.test(bodyText)
  }
  return false
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
}

function stripNoiseTags(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|template|svg|iframe|nav|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
}

function extractTitle(html) {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
  return match ? decodeHtmlEntities(match[1]).replace(/\s+/g, ' ').trim() : ''
}

function extractMainRegion(html) {
  const mainMatch =
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) ||
    html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ||
    html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)
  return mainMatch ? mainMatch[1] : html
}

function htmlToMarkdown(html) {
  const cleaned = stripNoiseTags(extractMainRegion(html))
  let out = cleaned

  // Preformatted code blocks first
  out = out.replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_, inner) => {
    const code = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).trim()
    return `\n\n\`\`\`\n${code}\n\`\`\`\n\n`
  })
  out = out.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, inner) => {
    const code = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
    return code ? `\`${code}\`` : ''
  })

  // Headings
  for (let level = 1; level <= 6; level++) {
    const re = new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)<\\/h${level}>`, 'gi')
    out = out.replace(re, (_, inner) => {
      const text = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
      return text ? `\n\n${'#'.repeat(level)} ${text}\n\n` : ''
    })
  }

  // Links
  out = out.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
    const label = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
    if (!label) return ''
    if (/^javascript:/i.test(href)) return label
    return `[${label}](${href})`
  })

  // Lists & paragraphs
  out = out.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => {
    const text = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
    return text ? `\n- ${text}` : ''
  })
  out = out.replace(/<br\s*\/?>/gi, '\n')
  out = out.replace(/<\/(p|div|section|tr|blockquote|ul|ol|table)>/gi, '\n\n')
  out = out.replace(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi, (_, inner) => {
    const cell = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
    return ` ${cell} |`
  })

  // Strip remaining tags
  out = out.replace(/<[^>]+>/g, '')
  out = decodeHtmlEntities(out)
  return out
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function htmlToPlainText(html) {
  return htmlToMarkdown(html)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/^#{1,6}\s+/gm, '')
    .trim()
}

async function readBodyLimited(response, maxBytes = MAX_RESPONSE_BYTES) {
  if (!response.body) return { text: '', truncated: false }
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  let truncated = false
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    if (!value) continue
    if (total + value.byteLength > maxBytes) {
      const remaining = maxBytes - total
      if (remaining > 0) chunks.push(value.subarray(0, remaining))
      truncated = true
      try {
        await reader.cancel()
      } catch {
        // ignore
      }
      break
    }
    chunks.push(value)
    total += value.byteLength
  }
  const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)))
  return { text: merged.toString('utf8'), truncated }
}

async function fetchWithTimeout(url, accept, timeoutMs, fetchFn = globalThis.fetch) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchFn(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'oh-my-slim-orca-smartfetch/0.1',
        Accept: accept,
      },
    })
  } finally {
    clearTimeout(timer)
  }
}

function cacheKeyFor(url, format) {
  return crypto.createHash('sha256').update(`${format}:${url}`).digest('hex')
}

function readCache(key) {
  const mem = memoryCache.get(key)
  if (mem && Date.now() - mem.savedAt < CACHE_TTL_MS) return mem.payload
  try {
    const file = path.join(CACHE_DIR, `${key}.json`)
    if (!fs.existsSync(file)) return null
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (Date.now() - parsed.savedAt < CACHE_TTL_MS) {
      memoryCache.set(key, parsed)
      return parsed.payload
    }
  } catch {
    // ignore cache errors
  }
  return null
}

function writeCache(key, payload) {
  const entry = { savedAt: Date.now(), payload }
  memoryCache.set(key, entry)
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true })
    fs.writeFileSync(path.join(CACHE_DIR, `${key}.json`), JSON.stringify(entry), 'utf8')
  } catch {
    // ignore disk cache write errors
  }
}

export async function runSmartfetch(args, fetchFn = globalThis.fetch) {
  const rawUrl = String(args?.url || '').trim()
  if (!rawUrl) throw new Error('url is required')
  const format = args?.format === 'text' || args?.format === 'html' ? args.format : 'markdown'
  const timeoutMs = Math.min(
    MAX_TIMEOUT_MS,
    Math.max(1000, Number(args?.timeout ? Number(args.timeout) * 1000 : DEFAULT_TIMEOUT_MS)),
  )
  const maxChars = Math.min(80_000, Math.max(500, Number(args?.max_chars || 24_000)))

  const { url, fallbackUrl } = normalizeUrl(rawUrl)
  const key = cacheKeyFor(url, format)
  if (!args?.skip_cache) {
    const cached = readCache(key)
    if (cached) {
      return `${cached}\n\n[smartfetch: served from cache]`
    }
  }

  const accept =
    format === 'markdown'
      ? 'text/markdown, text/html;q=0.9, text/plain;q=0.8, */*;q=0.1'
      : format === 'text'
        ? 'text/plain, text/markdown;q=0.9, text/html;q=0.8, */*;q=0.1'
        : 'text/html, application/xhtml+xml, */*;q=0.1'

  let response
  try {
    response = await fetchWithTimeout(url, accept, timeoutMs, fetchFn)
  } catch (err) {
    if (!fallbackUrl) throw err
    response = await fetchWithTimeout(fallbackUrl, accept, timeoutMs, fetchFn)
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase()
  const { text: rawBody, truncated } = await readBodyLimited(response)

  if (isChallengePage(response.status, response.headers, rawBody)) {
    return `Blocked by anti-bot challenge at ${response.url || url} (HTTP ${response.status}). Stopped without bypassing.`
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${response.url || url}`)
  }

  let bodyOut = rawBody
  let title = ''
  const looksHtml =
    contentType.includes('html') || /^\s*(<!doctype html|<html\b|<head\b|<body\b)/i.test(rawBody)

  if (looksHtml && format !== 'html') {
    title = extractTitle(rawBody)
    bodyOut = format === 'text' ? htmlToPlainText(rawBody) : htmlToMarkdown(rawBody)
  }

  // Probe /llms.txt hint for docs sites
  let llmsNote = ''
  const parsedUrl = new URL(response.url || url)
  if (format !== 'html' && isDocsLikeUrl(parsedUrl)) {
    try {
      const probe = await fetchWithTimeout(`${parsedUrl.origin}/llms.txt`, 'text/plain', 3000, fetchFn)
      if (probe.ok) {
        llmsNote = `llms_txt: ${parsedUrl.origin}/llms.txt`
      }
    } catch {
      // ignore probe failure
    }
  }

  let clipped = bodyOut
  let clippedByChars = false
  if (clipped.length > maxChars) {
    clipped = `${clipped.slice(0, maxChars)}\n\n[..content truncated at ${maxChars} chars..]`
    clippedByChars = true
  } else if (truncated) {
    clipped = `${clipped}\n\n[..content truncated at ${MAX_RESPONSE_BYTES} bytes..]`
  }

  const metaLines = [
    '---',
    `url: ${JSON.stringify(response.url || url)}`,
    title ? `title: ${JSON.stringify(title)}` : '',
    llmsNote,
    truncated || clippedByChars ? 'truncated: true' : '',
    '---',
  ].filter(Boolean)

  const output = `${metaLines.join('\n')}\n\n${clipped}`
  if (!args?.skip_cache) {
    writeCache(key, output)
  }
  return output
}

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.orca',
  'dist',
  'build',
  '.next',
  '.venv',
  '__pycache__',
])

function runCodemapScan(args) {
  const rootDir = path.resolve(String(args?.root || process.cwd()))
  const maxDepth = Math.min(6, Math.max(1, Number(args?.max_depth || 3)))
  const maxFiles = Math.min(300, Math.max(10, Number(args?.max_files || 120)))

  if (!fs.existsSync(rootDir)) {
    throw new Error(`Directory not found: ${rootDir}`)
  }

  const lines = [`# Codemap Scan: ${rootDir}`, '']
  let count = 0

  function walk(dir, depth, relPrefix) {
    if (depth > maxDepth || count >= maxFiles) return
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (count >= maxFiles) break
      if (SKIP_DIRS.has(entry.name)) continue
      const fullPath = path.join(dir, entry.name)
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        lines.push(`${'  '.repeat(depth)}- ${rel}/`)
        walk(fullPath, depth + 1, rel)
      } else {
        count++
        let lineCount = ''
        try {
          const stat = fs.statSync(fullPath)
          if (stat.size <= 256 * 1024) {
            const text = fs.readFileSync(fullPath, 'utf8')
            lineCount = ` (${text.split('\n').length} lines)`
          } else {
            lineCount = ` (${Math.round(stat.size / 1024)} KB)`
          }
        } catch {
          // ignore
        }
        lines.push(`${'  '.repeat(depth)}- ${rel}${lineCount}`)
      }
    }
  }

  walk(rootDir, 0, '')
  if (count >= maxFiles) {
    lines.push('', `[truncated at ${maxFiles} files]`)
  }
  return lines.join('\n')
}

const TOOLS = [
  {
    name: 'smartfetch',
    description:
      'Fetch a web page or documentation URL and extract clean Markdown or plain text (with URL normalization, llms.txt detection, and caching). Stops on anti-bot challenges without bypassing.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'HTTP or HTTPS URL to fetch.' },
        format: {
          type: 'string',
          enum: ['markdown', 'text', 'html'],
          description: 'Output format (default: markdown).',
        },
        timeout: {
          type: 'number',
          description: 'Request timeout in seconds (1-120, default 20).',
        },
        max_chars: {
          type: 'number',
          description: 'Maximum characters to return (500-80000, default 24000).',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'slim_codemap_scan',
    description:
      'Scan a local repository directory into a compact hierarchical file & line-count outline for Codemap documentation.',
    inputSchema: {
      type: 'object',
      properties: {
        root: { type: 'string', description: 'Absolute path to repository root.' },
        max_depth: { type: 'number', description: 'Max traversal depth (1-6, default 3).' },
        max_files: { type: 'number', description: 'Max files to list (10-300, default 120).' },
      },
      required: ['root'],
    },
  },
]

function writeMessage(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`)
}

async function handleRequest(req) {
  const { id, method, params } = req
  if (method === 'initialize') {
    writeMessage({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    })
    return
  }

  if (method === 'notifications/initialized' || id === undefined) {
    return
  }

  if (method === 'ping') {
    writeMessage({ jsonrpc: '2.0', id, result: {} })
    return
  }

  if (method === 'tools/list') {
    writeMessage({ jsonrpc: '2.0', id, result: { tools: TOOLS } })
    return
  }

  if (method === 'tools/call') {
    const toolName = params?.name
    const args = params?.arguments ?? {}
    try {
      let text = ''
      if (toolName === 'smartfetch') {
        text = await runSmartfetch(args)
      } else if (toolName === 'slim_codemap_scan') {
        text = runCodemapScan(args)
      } else {
        writeMessage({
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${String(toolName)}` },
        })
        return
      }
      writeMessage({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text }] },
      })
    } catch (error) {
      writeMessage({
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [
            {
              type: 'text',
              text: error instanceof Error ? error.message : String(error),
            },
          ],
        },
      })
    }
    return
  }

  writeMessage({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${String(method)}` },
  })
}

const isMain =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]).toLowerCase() ===
    path.resolve(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, '$1')).toLowerCase()

if (isMain) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Number.POSITIVE_INFINITY })
  rl.on('line', (line) => {
    const trimmed = line.trim()
    if (!trimmed) return
    let parsed
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      return
    }
    void handleRequest(parsed)
  })
}
