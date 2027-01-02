import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const tsxCli = require.resolve('tsx/cli')

const major = Number(process.versions.node.split('.')[0])
const env = { ...process.env }

if (major >= 22) {
  env.NODE_OPTIONS = [env.NODE_OPTIONS, '--no-experimental-require-module']
    .filter(Boolean)
    .join(' ')
}

const result = spawnSync(process.execPath, [tsxCli, 'scripts/commands/compile.ts'], {
  stdio: 'inherit',
  env
})

process.exit(result.status ?? 1)
