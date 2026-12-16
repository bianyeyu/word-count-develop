// Run with node --test tests/tableColumns.test.cjs (Node 18+).
const test = require('node:test');
const assert = require('node:assert/strict');
require('ts-node/register/transpile-only');
global.self = globalThis; // SDK browser entry point
const { bindings, saveColumn, syncColumns } = require('../src/utils/tableColumns');

function fixture() {
  const numbers = new Map();
  let config;
  const writes = [];
  const rem = (id, text, children = []) => ({
    _id: id,
    text: [text],
    isProperty: async () => false,
    isPowerupSlot: async () => false,
    isPowerupProperty: async () => false,
    getChildrenRem: async () => children,
    getTagPropertyValue: async (col) => numbers.get(id + col),
    setTagPropertyValue: async (col, value) => {
      numbers.set(id + col, value);
      writes.push([id, col, value[0]]);
    },
  });
  const cell = rem('value', { i: 'q', _id: 'size' });
  cell.backText = ['12345'];
  const rows = [rem('r', 'Quartz river', [cell, rem('c', 'Blue sky', [rem('d', '兔子')])])];
  const column = () => ({
    parent: 'tag',
    type: 'number',
    isProperty: async () => true,
    async getPropertyType() {
      return this.type;
    },
  });
  const rems = { tag: { taggedRem: async () => rows }, size: column(), length: column() };
  const plugin = {
    rem: { findOne: async (id) => rems[id] },
    richText: { toString: async (rt) => rt.join('') },
    settings: { getSetting: async () => true },
    storage: {
      getSynced: async () => config,
      setSynced: async (_, next) => {
        config = next;
      },
    },
  };
  const save = (id, m, sub = false, replace = false) =>
    saveColumn(plugin, { columnId: id, tagId: 'tag' }, m, sub, replace);
  const run = async (active = () => true) => syncColumns(plugin, await bindings(plugin), active);
  return { plugin, rows, rems, numbers, writes, save, run, rem };
}

test('counts new rows, excludes nested property values, and writes only changes', async () => {
  const { save, run, writes, rows, rem } = fixture();
  await save('size', 'words');
  await save('length', 'characters', true);
  await run();
  assert.deepEqual(writes, [
    ['r', 'size', '2'],
    ['r', 'length', '20'],
  ]);
  await run();
  assert.equal(writes.length, 2);
  rows.push(rem('r2', '星星 hello'));
  await run();
  assert.deepEqual(writes.slice(-2), [
    ['r2', 'size', '3'],
    ['r2', 'length', '7'],
  ]);
  await save('length', 'none');
  rows[0].text = ['One'];
  await run();
  assert.deepEqual(writes.slice(4), [['r', 'size', '1']]);
});

test('zero is an existing value and requires confirmation before activation', async () => {
  const { numbers, save, run, writes } = fixture();
  numbers.set('rsize', ['0']);
  assert.equal(await save('size', 'words'), 'confirm');
  await run();
  assert.equal(writes.length, 0);
  assert.equal(await save('size', 'words', false, true), 'saved');
  await run();
  assert.deepEqual(numbers.get('rsize'), ['2']);
});

test('no writes after cancellation, column type change, move or deletion', async () => {
  const { save, run, writes, rems } = fixture();
  await save('size', 'words');
  await run(() => false);
  rems.size.type = 'text';
  await run();
  await assert.rejects(save('size', 'characters'));
  rems.size.type = 'number';
  rems.size.parent = 'different';
  await run();
  delete rems.size;
  await run();
  assert.deepEqual(writes, []);
});
