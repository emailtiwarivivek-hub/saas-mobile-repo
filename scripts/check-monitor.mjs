import assert from 'node:assert/strict';
import { cleanEvent } from '../src/lib/cleanEvent.ts';

const text = 'Failed a+b@example.org 123456, +91 98765-43210 aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee https://example.org:8080/path?q=secret#id';
const frame = { platform: 'hermes', filename: 'index.android.bundle', function: 'pay', lineno: 1, colno: 42, in_app: true, chunk_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' };
const send = (list, more) => cleanEvent({ uuid: 'u', event: '$exception', distinct_id: 'secret', properties: { $exception_list: list, ...more }, $set: { name: 'secret' } });
const value = text => send([{ type: 'Error', value: text }]).properties.$exception_list[0].value;

assert.equal(value('call (212) 555.0198 from 192.168.1.10'), 'call [number] from [number]');
assert.equal(value(text), 'Failed [email] [number], [number] [uuid] https://example.org:8080');
assert.equal(send([{ type: 'SyntaxError', value: 'Unexpected token a, "{"diagnosis":asthma}" is not valid JSON' }]).properties.$exception_list[0].value, 'unreadable text');
const saved = JSON.parse(JSON.stringify(send(
  [{ type: 'Error', value: 'x', extra: 'secret', stacktrace: { type: 'raw', frames: [{ ...frame, vars: 'secret' }] } }],
  { $app_version: '1.0', $device_name: 'secret', $ip: 'secret', $exception_steps: ['secret'] },
)));
assert.ok(!JSON.stringify(saved).includes('secret'));
assert.deepEqual(saved.properties.$exception_list[0].stacktrace.frames, [frame]);
assert.equal(saved.properties.$app_version, '1.0');
assert.equal(send([{ type: 'ApiError', value: 'No such order' }]), null);
assert.equal(cleanEvent({ event: 'Application Opened', properties: {} }), null);
