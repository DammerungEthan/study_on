const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { limpiarTemporalesPdf } = require('../electron/exportar-pdf.cjs');

test('al arrancar se borran los HTML temporales de PDF y nada más', async () => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'study-on-pdf-'));
  fs.writeFileSync(path.join(carpeta, 'study-on-export-00000000-0000-4000-8000-000000000000.html'), 'apunte');
  fs.writeFileSync(path.join(carpeta, 'otro.html'), 'ajeno');
  await limpiarTemporalesPdf(carpeta);
  await limpiarTemporalesPdf(path.join(carpeta, 'no-existe'));
  assert.deepEqual(fs.readdirSync(carpeta), ['otro.html']);
  fs.rmSync(carpeta, { recursive: true, force: true });
});
