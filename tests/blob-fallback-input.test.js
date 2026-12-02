'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { DATASETS, canonicalTimestamp, parseOptions, readBlobSnapshot, readMcpSnapshot } = require('../scripts/refresh-static-fallbacks');

test('separate Blob export accepts one complete canonical store capture', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'blob-export-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const filename = path.join(directory, 'snapshot.json');
  const meta = {};
  const rows = DATASETS.map(dataset => {
    const data = JSON.parse(fs.readFileSync(dataset.filePath));
    meta[dataset.category] = { status: 'ok', source: 'fixture', last_fetch: canonicalTimestamp(data) };
    return { key: dataset.storageKey, data };
  });
  const snapshot = { provider: 'netlify-blobs', site_id: '8aa543db-b4bd-4631-98f8-221440055c41', store: 'live-data', rows: [...rows, {key: 'meta', data: meta}] };
  const save = value => fs.writeFileSync(filename, JSON.stringify(value));
  save(snapshot);
  assert.equal(readBlobSnapshot(filename)('fuel-latest').key, 'fuel-latest');
  assert.throws(() => readMcpSnapshot(filename));
  for (const edit of [s => s.site_id = 'other', s => s.store = 'other', s => s.provider = 'mcp',
    s => s.rows.pop(), s => s.rows.push(s.rows[0]), s => s.rows[0].data = null,
    s => s.rows.at(-1).data.fuel.status = 'failed', s => s.rows.at(-1).data.fuel.last_fetch = '2001-01-01']) {
    const changed = structuredClone(snapshot);
    edit(changed);
    save(changed);
    assert.throws(() => readBlobSnapshot(filename));
  }
});
test('CLI rejects missing or conflicting input and retains existing MCP/DB modes', () => {
  assert.deepEqual(parseOptions([]), {});
  assert.deepEqual(parseOptions(['--snapshot-file','old']), { snapshotFile:'old' });
  assert.deepEqual(parseOptions(['--check','--blob-snapshot-file','new']), { check:true, blobSnapshotFile:'new' });
  for (const args of [['--blob-snapshot-file'], ['--blob-snapshot-file','--check'], ['--snapshot-file','a','--blob-snapshot-file','b']]) {
    assert.throws(() => parseOptions(args));
  }
});
