import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import mdx from '@astrojs/mdx'
import { unified } from '@astrojs/markdown-remark'
import partytown from '@astrojs/partytown'
import icon from 'astro-icon'
import rehypeFigureTitle from 'rehype-figure-title'
import { rehypeAccessibleEmojis } from 'rehype-accessible-emojis'
import rehypeExternalLinks from 'rehype-external-links'
import { remarkReadingTime } from './src/plugins/remark-reading-time.mjs'
import { remarkModifiedTime } from './src/plugins/remark-modified-time.mjs'
import filterSitemap from './src/plugins/filter-sitemap.mjs'

// https://astro.build/config
export default defineConfig({
    site: 'https://im1010ioio.dev',
    base: '/',
    integrations: [
        mdx(),
        icon(),
        filterSitemap,
        partytown({
            config: {
                forward: ['dataLayer.push'],
            },
        }),
    ],
    vite: {
        plugins: [tailwindcss()],
    },
    markdown: {
        processor: unified({
            remarkPlugins: [remarkReadingTime, remarkModifiedTime],
            rehypePlugins: [
                rehypeFigureTitle,
                rehypeAccessibleEmojis,
                [rehypeExternalLinks, { target: '_blank', rel: ['noopener', 'noreferrer'] }],
            ],
        }),
    },
})
