import assert from 'node:assert/strict';
import { cleanEvent } from '../src/lib/cleanEvent.ts';

const text = 'Failed a+b@example.org 123456, +91 98765-43210 aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee https://example.org:8080/path?q=secret#id';
const frame = { filename: 'app:///index.android.bundle', lineno: 1, colno: 42 };
const event = {
  message: text,
  logentry: { message: text, params: ['secret'] },
  exception: { values: [{ value: text, stacktrace: { frames: [{ ...frame, vars: { secret: true } }] } }] },
  request: {}, user: {}, breadcrumbs: [], extra: {}, tags: {},
  contexts: {
    device: { model: 'Pixel', name: 'secret', id: 'secret', device_unique_identifier: 'secret' },
    os: { name: 'Android' }, app: { app_version: '1.0' }, other: { secret: true },
  },
  release: 'blade', dist: '1', debug_meta: { images: [] },
};

assert.equal(cleanEvent({ message: 'call (212) 555.0198 from 192.168.1.10' }).message, 'call [number] from [number]');
const parse = { exception: { values: [{ type: 'SyntaxError', value: 'Unexpected token a, "{"diagnosis":asthma}" is not valid JSON' }] } };
assert.equal(cleanEvent(parse).exception.values[0].value, 'unreadable text');
const result = cleanEvent(event);
assert.equal(result.message, 'Failed [email] [number], [number] [uuid] https://example.org:8080');
assert.equal(result.logentry.message, result.message);
assert.equal(result.exception.values[0].value, result.message);
for (const key of ['request', 'user', 'breadcrumbs', 'extra', 'tags']) assert.ok(!(key in result));
const saved = JSON.parse(JSON.stringify(result));
assert.ok(!JSON.stringify(saved).includes('secret'));
assert.deepEqual(saved.exception.values[0].stacktrace.frames, [frame]);
assert.deepEqual(saved.contexts.device, { model: 'Pixel' });
for (const key of ['release', 'dist', 'debug_meta']) assert.deepEqual(saved[key], event[key]);
