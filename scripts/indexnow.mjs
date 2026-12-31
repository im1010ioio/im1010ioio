import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import process from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const { URL, fetch, AbortSignal } = globalThis
const host = readFileSync('public/CNAME', 'utf8').trim()
const origin = `https://${host}`

function pagePath(url) {
    const page = new URL(url)
    if (url !== `${origin}${page.pathname}` || !page.pathname.endsWith('/')) {
        throw new Error(`Unexpected sitemap URL: ${url}`)
    }
    return fileURLToPath(`file://${page.pathname}`)
}

function snapshot() {
    const sitemap = readFileSync('dist/sitemap.xml', 'utf8')
    const pages = {}
    for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
        const url = loc.replaceAll('&amp;', '&')
        const html = readFileSync(`dist${pagePath(url)}index.html`, 'utf8')
        // Include list sections after </main>, but ignore shared navigation, CSS and footer year.
        const start = html.indexOf('<main')
        const end = html.lastIndexOf('<footer')
        const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
        if (canonical && canonical !== loc && canonical !== url) {
            throw new Error(`Check canonical URL: ${url}`)
        }
        // Standalone pages may use their own layout instead of BaseLayout.
        const content = start >= 0 && end > start ? html.slice(start, end) : html
        const metadata = html.match(
            /<title>.*?<\/title>|<meta (?:name="(?:description|robots)"|property="og:[^"]+")[^>]*>/gs
        )
        pages[url] = createHash('sha256')
            .update(metadata?.join('') ?? '')
            .update(content)
            .digest('hex')
    }
    if (!Object.keys(pages).length) {
        throw new Error('Empty sitemap. Refusing to report all pages as removed.')
    }
    return pages
}

function readKey() {
    const files = readdirSync('public').filter((name) => /^[a-f0-9]{32}\.txt$/.test(name))
    if (files.length !== 1) {
        throw new Error('Expected one IndexNow key file in public/')
    }
    const key = readFileSync(`public/${files[0]}`, 'utf8').trim()
    if (`${key}.txt` !== files[0]) {
        throw new Error('IndexNow key does not match its filename')
    }
    return key
}

async function verifyKey(key) {
    // GitHub Pages can take a moment to serve the first deployment.
    for (let attempt = 1; attempt <= 6; attempt++) {
        const response = await fetch(`${origin}/${key}.txt`, {
            redirect: 'error',
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
        })
        if (response.status === 200 && (await response.text()).trim() === key) {
            return
        }
        if (attempt < 6) {
            await sleep(10000)
        }
    }
    throw new Error(`IndexNow key is not available on ${host}`)
}

async function submit(pages, previous) {
    const urls = new Set([...Object.keys(pages), ...Object.keys(previous)])
    const changed = [...urls].filter((url) => pages[url] !== previous[url])
    changed.forEach(pagePath)
    process.stdout.write(`IndexNow: ${changed.length} URL(s) changed.\n`)
    if (!changed.length) {
        return
    }
    const key = readKey()
    await verifyKey(key)
    for (let offset = 0; offset < changed.length; offset += 10000) {
        const urlList = changed.slice(offset, offset + 10000)
        process.stdout.write(`${urlList.join('\n')}\n`)
        const response = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({ host, key, urlList }),
            redirect: 'error',
            signal: AbortSignal.timeout(30000),
        })
        if (![200, 202].includes(response.status)) {
            throw new Error(`IndexNow submission failed: HTTP ${response.status}`)
        }
        process.stdout.write(
            response.status === 202 ? 'HTTP 202: key verification pending.\n' : 'HTTP 200: received.\n'
        )
    }
}

if (process.argv[2] === 'snapshot') {
    process.stdout.write(`${JSON.stringify(snapshot())}\n`)
} else if (process.argv[2] === 'submit') {
    const previous = existsSync('previous/indexnow.json')
        ? JSON.parse(readFileSync('previous/indexnow.json', 'utf8'))
        : {}
    await submit(JSON.parse(readFileSync('indexnow.json', 'utf8')), previous)
} else {
    throw new Error('Expected snapshot or submit')
}
