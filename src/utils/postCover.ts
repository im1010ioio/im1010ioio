import type { ImageMetadata } from 'astro'

const covers = import.meta.glob<ImageMetadata>('/src/assets/blogimages/**/cover.png', {
    eager: true,
    import: 'default',
})

export function getPostCover(collection: string, slug: string): ImageMetadata | undefined {
    return covers[`/src/assets/blogimages/${collection}/${slug}/cover.png`]
}
