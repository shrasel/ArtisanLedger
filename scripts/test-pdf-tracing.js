// Verify the files Next.js will ship to both serverless PDF entry points.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fontDir = path.join(root, 'node_modules/pdfkit/js/standard-fonts');
const standardFonts = fs.readdirSync(fontDir).filter((name) => /\.(cjs|mjs)$/.test(name));
assert.ok(standardFonts.length > 0, 'PDFKit standard fonts must be installed');
for (const endpoint of ['pdf', 'dispatch']) {
  const trace = path.join(root, '.next/server/app/api/invoices/[id]', endpoint, 'route.js.nft.json');
  const files = new Set(JSON.parse(fs.readFileSync(trace, 'utf8')).files.map((file) => path.resolve(path.dirname(trace), file)));
  for (const font of standardFonts) {
    assert.ok(files.has(path.join(fontDir, font)), `${endpoint} deployment is missing standard font ${font}`);
  }
  console.log(`${endpoint}: all ${standardFonts.length} PDFKit standard font files traced`);
}
