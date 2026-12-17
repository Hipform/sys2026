import assert from 'node:assert/strict'
import { inflateSync } from 'node:zlib'
import { degrees, PDFDocument, PDFName } from 'pdf-lib'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { selectionRects } = await server.ssrLoadModule('/src/lib/pdfSelection.ts')
  const { exportAnnotatedPdf } = await server.ssrLoadModule('/src/lib/exportPdf.ts')
  const rects = selectionRects([
    { left: 60, top: 100, right: 160, bottom: 140 },
    { left: 0, top: 150, right: 100, bottom: 190 },
    { left: 100, top: 190, right: 100, bottom: 230 },
  ], { left: 20, top: 40, right: 1660, bottom: 2040 }, 2)
  assert.deepEqual(rects, [
    { x: 20, y: 30, width: 50, height: 20 },
    { x: 0, y: 55, width: 40, height: 20 },
  ])

  const source = await PDFDocument.create()
  source.addPage([410, 500])
  const rotated = source.addPage([600, 600])
  rotated.setCropBox(10, 20, 500, 410)
  rotated.setRotation(degrees(90))
  const items = ['highlight', 'underline'].map((mode) => ({
    id: mode, mode, type: 'pdf-markup', color: '#2563eb', rects,
  }))
  const { blob, vector } = await exportAnnotatedPdf(
    (await source.save()).buffer, 2, new Map([[1, structuredClone(items)], [2, items]]),
  )
  assert.equal(vector, true)
  const output = await PDFDocument.load(await blob.arrayBuffer())
  function commandsFor(index) {
    const streams = output.getPage(index).node.lookup(PDFName.of('Contents'))
    return streams.asArray().map((ref) =>
      inflateSync(output.context.lookup(ref).contents).toString(),
    ).join('\n')
  }
  const commands = commandsFor(0)
  assert.match(commandsFor(1), /35 30 m/)
  assert.match(commandsFor(1), /35 55 l/)
  assert.equal(commands.match(/^f$/gm)?.length, 2)
  assert.equal(commands.match(/^S$/gm)?.length, 2)
  assert.match(commands, /10 475 m/)
  assert.match(commands, /35 475 l/)
  console.log('PDF selection geometry and vector export passed')
} finally {
  await server.close()
}
