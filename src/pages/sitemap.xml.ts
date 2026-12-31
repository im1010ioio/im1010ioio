import { globSync, statSync } from 'node:fs'
import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { gitModifiedTime } from '../plugins/remark-modified-time.mjs'

// These settings supplement discovered pages. They never create URLs.
const pageSettings: Record<string, { priority?: number; sources?: string[] }> = {
    '/': { priority: 1, sources: ['src/content/blog', 'src/content/polaris-lab'] },
    '/blog/': { priority: 0.9, sources: ['src/content/blog'] },
    '/polaris-lab/': { priority: 0.9, sources: ['src/content/polaris-lab'] },
    '/now/': { sources: ['src/content/now/now.md'] },
    '/privacy/': { priority: 0.64 },
}

export const GET: APIRoute = async ({ site }) => {
    if (!site) {
        throw new Error('Set site in astro.config.mjs to generate the sitemap.')
    }

    const pages = new Map<string, { lastmod: Date; priority: number }>()
    for (const file of globSync('**/*.{astro,md,mdx,html}', { cwd: 'src/pages' })) {
        // Collection routes are resolved below using their actual Astro IDs.
        if (file.includes('[') || file.split('/').some((part) => part.startsWith('_'))) {
            continue
        }
        const route = `/${file}`.replace(/\.[^.]+$/, '').replace(/\/index$/, '')
        const path = `${route}/`
        if (path === '/404/' || path === '/500/') {
            continue
        }
        const source = `src/pages/${file}`
        const { priority = 0.7, sources = [] } = pageSettings[path] ?? {}
        const lastmod = gitModifiedTime(source, ...sources) ?? statSync(source).mtime
        pages.set(path, { lastmod, priority })
    }

    for (const collection of ['blog', 'polaris-lab'] as const) {
        for (const entry of await getCollection(collection)) {
            const modified = entry.filePath ? gitModifiedTime(entry.filePath) : undefined
            pages.set(`/${collection}/${entry.id}/`, {
                lastmod: modified ?? entry.data.updatedDate ?? entry.data.pubDate,
                priority: entry.data.priority ?? 0.7,
            })
        }
    }

    const sorted = [...pages].sort(([a], [b]) => a.localeCompare(b, 'en'))
    const urls = sorted.map(([path, { lastmod, priority }]) => {
        const loc = new URL(path, site).href.replaceAll('&', '&amp;')
        return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod.toISOString()}</lastmod>
    <priority>${priority.toFixed(2)}</priority>
  </url>`
    })

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`

    return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
