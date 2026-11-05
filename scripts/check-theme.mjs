import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const index = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const source = index.match(/<script id="theme-init">([\s\S]*?)<\/script>/)[1];
const key = 'algorithms-course.theme.v1';
const progressKey = 'algorithms-course.completed-lessons.v1';

function boot({ stored = null, values = new Map(), readFails = false, writeFails = false, storageFails = false, metaExists = true } = {}) {
  if (stored !== null) values.set(key, stored);
  const writes = [];
  const attributes = new Map();
  const root = { style: {}, setAttribute: (name, value) => attributes.set(name, value) };
  const meta = new Map();
  let mediaReads = 0;
  const storage = {
    getItem(name) { if (readFails) throw Error('blocked read'); return values.get(name) ?? null; },
    setItem(name, value) { if (writeFails) throw Error('quota'); writes.push([name, value]); values.set(name, value); }
  };
  const window = {
    get localStorage() { if (storageFails) throw Error('storage unavailable'); return storage; },
    matchMedia() { mediaReads++; return { matches: true }; }
  };
  const document = { documentElement: root, querySelector: () => metaExists ? { setAttribute: (name, value) => meta.set(name, value) } : null };
  runInNewContext(source, { window, document });
  return { api: window.courseTheme, values, writes, attributes, root, meta, mediaReads: () => mediaReads };
}

test('fresh visitor gets dark before application DOM exists, independently of media preference', () => {
  const state = boot();
  assert.equal(state.api.current, 'dark');
  assert.equal(state.attributes.get('data-theme'), 'dark');
  assert.equal(state.root.style.colorScheme, 'dark');
  assert.equal(state.mediaReads(), 0);
  assert.deepEqual(state.writes, []);
});

test('explicit light and dark preferences are restored at bootstrap', () => {
  for (const stored of ['light', 'dark']) {
    const state = boot({ stored });
    assert.equal(state.api.current, stored);
    assert.equal(state.attributes.get('data-theme'), stored);
    assert.equal(state.root.style.colorScheme, stored);
    assert.deepEqual(state.writes, []);
  }
});

test('invalid stored values fall back to dark without rewriting user data', () => {
  for (const stored of ['', 'system', 'LIGHT', 'null', 'undefined', '"light"']) {
    const state = boot({ stored });
    assert.equal(state.api.current, 'dark');
    assert.equal(state.values.get(key), stored);
  }
});

test('unavailable storage and throwing reads still allow a session theme choice', () => {
  for (const options of [{ storageFails: true }, { readFails: true }]) {
    const state = boot(options);
    assert.equal(state.api.current, 'dark');
    assert.doesNotThrow(() => state.api.set('light'));
    assert.equal(state.api.current, 'light');
    assert.equal(state.attributes.get('data-theme'), 'light');
  }
});

test('a failed write preserves the current session choice and native control palette', () => {
  const state = boot({ writeFails: true });
  state.api.set('light');
  assert.equal(state.api.current, 'light');
  assert.equal(state.root.style.colorScheme, 'light');
  state.api.set('dark');
  assert.equal(state.api.current, 'dark');
});

test('switching persists only the theme key and restores it on a new load', () => {
  const values = new Map([[progressKey, '["algods-u1-l3"]'], ['unrelated', 'keep']]);
  const state = boot({ values });
  state.api.set('light');
  assert.deepEqual(state.writes, [[key, 'light']]);
  assert.equal(values.get(progressKey), '["algods-u1-l3"]');
  assert.equal(values.get('unrelated'), 'keep');
  const reloaded = boot({ values });
  assert.equal(reloaded.api.current, 'light');
  reloaded.api.set('dark');
  assert.equal(boot({ values }).api.current, 'dark');
});

test('unsupported programmatic choices do not change presentation or persisted preference', () => {
  const state = boot({ stored: 'light' });
  for (const value of ['system', null, undefined, {}, 'Dark']) state.api.set(value);
  assert.equal(state.api.current, 'light');
  assert.equal(state.attributes.get('data-theme'), 'light');
  assert.deepEqual(state.writes, []);
});

test('browser chrome updates with the palette and a missing meta tag is harmless', () => {
  const state = boot();
  const darkChrome = state.meta.get('content');
  state.api.set('light');
  assert.notEqual(state.meta.get('content'), darkChrome);
  state.api.set('dark');
  assert.equal(state.meta.get('content'), darkChrome);
  const noMeta = boot({ metaExists: false });
  assert.doesNotThrow(() => noMeta.api.set('light'));
});
