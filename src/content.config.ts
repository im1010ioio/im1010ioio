import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { glob } from 'astro/loaders'

const blog = defineCollection({
    loader: glob({ pattern: '**/*.+(md|mdx)', base: './src/content/blog' }),
    // Type-check frontmatter using a schema
    schema: z.object({
        title: z.string(),
        description: z.string(),
        pubDate: z.coerce.date(),
        updatedDate: z.coerce.date().optional(),
        coverImageCredit: z.string().optional(),
        priority: z.number().optional(),
    }),
})

const polarisLabCollection = defineCollection({
    loader: glob({ pattern: '**/*.+(md|mdx)', base: './src/content/polaris-lab' }),
    // Type-check frontmatter using a schema
    schema: z.object({
        title: z.string(),
        description: z.string(),
        pubDate: z.coerce.date(),
        updatedDate: z.coerce.date().optional(),
        coverImageCredit: z.string().optional(),
        priority: z.number().optional(),
    }),
})

const nowCollection = defineCollection({
    loader: glob({ pattern: '**/*.+(md|mdx)', base: './src/content/now' }),
    schema: z.object({
        title: z.string(),
        description: z.string(),
        pubDate: z.coerce.date(),
        coverImageCredit: z.string().optional(),
    }),
})

export const collections = { blog, 'polaris-lab': polarisLabCollection, now: nowCollection }
