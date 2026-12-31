import { execFileSync } from 'node:child_process'
import { statSync } from 'node:fs'

export function gitModifiedTime(...paths) {
    try {
        const result = execFileSync('git', ['--literal-pathspecs', 'log', '-1', '--format=%cI', '--', ...paths], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim()
        return result ? new Date(result) : undefined
    } catch {
        // A source archive may have no Git history.
        return undefined
    }
}

export function remarkModifiedTime() {
    return function (_tree, file) {
        const filepath = file.history[0]
        const modified = gitModifiedTime(filepath) ?? statSync(filepath).mtime
        file.data.astro.frontmatter.lastModified = modified.toISOString()
    }
}
