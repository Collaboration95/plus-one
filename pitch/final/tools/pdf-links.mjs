// Add clickable link annotations to the exported (raster) PDF: the QR card and the URL line on slide 10 (page 11)
// open the live prototype. export.mjs rasterises the PDF to stay under 5 MB, which drops HTML links, so run this
// after every export:
//   PDFLIB=<dir containing node_modules/pdf-lib> node pitch/final/tools/pdf-links.mjs pitch/final/out/deck.pdf
// (pdf-lib is not a project dependency: npm i --no-save pdf-lib in a scratch dir and point PDFLIB at it.)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const require = createRequire(join(process.env.PDFLIB || process.cwd(), 'noop.js'))
const { PDFDocument, PDFName, PDFString } = require('pdf-lib')
const URL = 'https://plus-one.54-251-104-130.sslip.io/'
const file = process.argv[2] || 'pitch/final/out/deck.pdf'
const doc = await PDFDocument.load(readFileSync(file))
const page = doc.getPage(10)   // slide 10
const { width, height } = page.getSize(), k = width / 1920
/* stage px rects (x, y, w, h) on slide 10: the QR card and the "Live prototype" line under it */
const rects = [[1220, 278, 610, 610], [1160, 896, 730, 60]]
const annots = rects.map(([x, y, w, h]) => doc.context.register(doc.context.obj({
  Type: 'Annot', Subtype: 'Link', Border: [0, 0, 0],
  Rect: [x * k, height - (y + h) * k, (x + w) * k, height - y * k],
  A: { Type: 'Action', S: 'URI', URI: PDFString.of(URL) },
})))
const old = page.node.lookup(PDFName.of('Annots'))
page.node.set(PDFName.of('Annots'), doc.context.obj([...(old ? old.asArray() : []), ...annots]))
writeFileSync(file, await doc.save())
console.log(`pdf-links: ${annots.length} link(s) to ${URL} on page 11 of ${file}`)
