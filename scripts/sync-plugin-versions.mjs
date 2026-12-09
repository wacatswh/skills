// Changesets versions each workspace's package.json; Claude Code reads the
// version from .claude-plugin/plugin.json, so copy it there after `changeset version`.
import { readFileSync, writeFileSync } from 'node:fs'

const root = JSON.parse(readFileSync('package.json', 'utf8'))
for (const dir of root.workspaces) {
  const { version } = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'))
  const path = `${dir}/.claude-plugin/plugin.json`
  const plugin = JSON.parse(readFileSync(path, 'utf8'))
  if (plugin.version === version) continue
  writeFileSync(path, JSON.stringify({ ...plugin, version }, null, 2) + '\n')
  console.log(`${path}: ${plugin.version} -> ${version}`)
}
