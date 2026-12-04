import { assert, test } from 'orca/testing'
import { spawn } from 'node:child_process'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import { runSmartfetch } from './smartfetch-server.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SERVER_PATH = path.join(__dirname, 'smartfetch-server.mjs')

function startMcpClient() {
  const child = spawn(process.execPath, [SERVER_PATH], {
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  })
  let nextId = 1
  const pending = new Map()
  const rl = readline.createInterface({ input: child.stdout })
  rl.on('line', (line) => {
    const trimmed = line.trim()
    if (!trimmed) return
    const msg = JSON.parse(trimmed)
    const entry = pending.get(msg.id)
    if (entry) {
      pending.delete(msg.id)
      entry.resolve(msg)
    }
  })

  function call(method, params) {
    const id = nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(new Error(`Timeout waiting for ${method}`))
      }, 5000)
      pending.set(id, {
        resolve: (msg) => {
          clearTimeout(timer)
          resolve(msg)
        },
      })
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
    })
  }

  return {
    call,
    close: () => {
      rl.close()
      child.kill()
    },
  }
}

test('slim_tools MCP server initializes, lists tools, and runs slim_codemap_scan over stdio', async () => {
  const client = startMcpClient()
  try {
    const init = await client.call('initialize', {})
    assert.equal(init.result.serverInfo.name, 'slim-tools')

    const list = await client.call('tools/list', {})
    const names = list.result.tools.map((t) => t.name)
    assert.deepEqual(names, ['smartfetch', 'slim_codemap_scan'])

    const scan = await client.call('tools/call', {
      name: 'slim_codemap_scan',
      arguments: { root: path.resolve(__dirname, '..'), max_depth: 2 },
    })
    assert.match(scan.result.content[0].text, /orca-plugin\.json/)
  } finally {
    client.close()
  }
})

test('runSmartfetch normalizes URL, probes llms.txt, strips noise to Markdown, and refuses anti-bot challenges', async () => {
  const mockFetch = async (url) => {
    const u = String(url)
    if (u.endsWith('/llms.txt')) {
      return new Response('# docs index', { status: 200, headers: { 'content-type': 'text/plain' } })
    }
    if (u.includes('blocked.example')) {
      return new Response('Just a moment... cf-browser-verification', {
        status: 403,
        headers: { server: 'cloudflare', 'cf-mitigated': 'challenge', 'content-type': 'text/html' },
      })
    }
    return new Response(
      '<html><head><title>Slim Test Doc</title><script>var secret=1</script></head>' +
        '<body><nav>Skip me</nav><main><h1>Overview</h1><p>Read <a href="https://example.com/guide">Guide</a>.</p>' +
        '<pre><code>const ok = true</code></pre></main></body></html>',
      { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } },
    )
  }

  const md = await runSmartfetch(
    { url: 'http://docs.example.com/article#section', format: 'markdown', skip_cache: true },
    mockFetch,
  )
  assert.match(md, /url: "https:\/\/docs\.example\.com\/article"/)
  assert.match(md, /title: "Slim Test Doc"/)
  assert.match(md, /llms_txt: https:\/\/docs\.example\.com\/llms\.txt/)
  assert.match(md, /# Overview/)
  assert.match(md, /\[Guide\]\(https:\/\/example\.com\/guide\)/)
  assert.equal(md.includes('Skip me'), false)
  assert.equal(md.includes('var secret=1'), false)

  const blocked = await runSmartfetch(
    { url: 'https://blocked.example/paper', format: 'markdown', skip_cache: true },
    mockFetch,
  )
  assert.match(blocked, /Stopped without bypassing/)
})
