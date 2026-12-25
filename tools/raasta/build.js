// Bundle Raasta into site/raasta/editor.js. Run: npm install && npm run build
import { build } from 'esbuild'
import { copyFile, cp, mkdir } from 'node:fs/promises'

const out = new URL('../../site/raasta/', import.meta.url).pathname
await mkdir(out, { recursive: true })

// Mermaid is several megabytes in 200 files, too much for a small demo.
const noMermaid = {
  name: 'no-mermaid',
  setup(b) {
    b.onResolve({ filter: /^mermaid$/ }, () => ({ path: 'mermaid', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'throw new Error("Diagrams are off in this demo")' }))
  },
}

await build({
  stdin: { contents: 'export { createEditor } from "@raasta/editor"', resolveDir: import.meta.dirname },
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  legalComments: 'linked',
  outfile: out + 'editor.js',
  plugins: [noMermaid],
})

const from = new URL('node_modules/@raasta/editor/dist/', import.meta.url).pathname
await cp(from + 'fonts', out + 'fonts', { recursive: true })
for (const f of ['LICENSE', 'NOTICE']) await copyFile(from + f, `${out}${f}.txt`)
