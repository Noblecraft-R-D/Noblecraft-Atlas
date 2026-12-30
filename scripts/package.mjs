// 只打包版本库跟踪的静态网页。示例、源代码仓库元数据和测试不会进入安装包。
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'

const cwd = fileURLToPath(new URL('../', import.meta.url))
const git = args => execFileSync('git', args, { cwd, maxBuffer: 8 * 1024 * 1024 })
const files = git(['ls-files', '-z', '--', 'atlas', 'LICENSE', 'THIRD_PARTY.md']).toString().split('\0').filter(Boolean)
if (!files.includes('atlas/index.html') || !files.includes('LICENSE')) throw Error('请从 Git 工作副本运行打包脚本。')
const out = join(cwd, 'dist')
await mkdir(out)
for (const f of files) {
  const name = join(out, f.startsWith('atlas/') ? f : 'atlas/' + f)
  await mkdir(dirname(name), { recursive: true })
  await writeFile(name, git(['show', ':' + f]))
}
const page = await readFile(join(out, 'atlas/index.html'), 'utf8')
const home = page.replace(/(href|src)="(?!\/|#|[a-z]+:)/g, '$1="atlas/')
await writeFile(join(out, 'index.html'), home)
console.log('dist/ 已生成。只复制 atlas/ 可在不覆盖首页的情况下试用。')
