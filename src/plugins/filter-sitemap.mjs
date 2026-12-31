import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { URL } from 'node:url'

// Redirects and robots directives from layouts are only known after rendering.
function isIndexable(dir, loc) {
    const path = new URL(loc.replaceAll('&amp;', '&')).pathname
    const file = new URL(`.${path}index.html`, dir)
    if (!existsSync(file)) {
        return false
    }
    const html = readFileSync(file, 'utf8')
    const head = html.split(/<\/head>/i, 1)[0]
    for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
        if (/http-equiv=["']?refresh\b/i.test(tag)) {
            return false
        }
        if (/name=["']?robots\b/i.test(tag) && /\b(noindex|none)\b/i.test(tag)) {
            return false
        }
    }
    return true
}

export default {
    name: 'filter-sitemap',
    hooks: {
        'astro:build:done': ({ dir }) => {
            const file = new URL('sitemap.xml', dir)
            const xml = readFileSync(file, 'utf8')
            const filtered = xml.replace(
                / *<url>\s*<loc>([^<]+)<\/loc>.*?<\/url>\n?/gs,
                (entry, loc) => (isIndexable(dir, loc) ? entry : '')
            )
            if (filtered !== xml) {
                writeFileSync(file, filtered)
            }
        },
    },
}
