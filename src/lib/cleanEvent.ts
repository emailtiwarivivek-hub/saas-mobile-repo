import type { PostHogOptions } from 'posthog-react-native';

type BeforeSend = Extract<NonNullable<PostHogOptions['before_send']>, (...args: never[]) => unknown>;
type CaptureEvent = Parameters<BeforeSend>[0];
type Json = NonNullable<CaptureEvent['properties']>[string];

// The library's own types leave the inside of an event open.
type Frame = { filename?: string; function?: string; module?: string; platform?: string; chunk_id?: string; lineno?: number; colno?: number; in_app?: boolean };
type Exception = {
  type?: string; value?: string; stacktrace?: { frames?: Frame[] };
  mechanism?: { type?: string; source?: string; handled?: boolean; synthetic?: boolean; exception_id?: number; parent_id?: number };
};

function clean(text?: string) {
  return text
    ?.replace(/\b([a-z][a-z\d+.-]*:\/\/)([^\s/?#]*)(?:[/?#][^\s]*)?/gi,
      (_, scheme, host) => scheme + host.slice(host.lastIndexOf('@') + 1))
    .replace(/[^\s<>@]+@[^\s<>@]+/g, '[email]')
    .replace(/[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}/gi, '[uuid]')
    .replace(/(?:\d{1,3}\.){3}\d{1,3}|\+?\(?\d(?:[\s().+-]*\d){5,}/g, '[number]');
}

function cleanFrame(frame: Frame): Frame {
  return {
    platform: frame.platform, filename: clean(frame.filename), function: clean(frame.function), module: clean(frame.module),
    lineno: frame.lineno, colno: frame.colno, in_app: frame.in_app,
    chunk_id: frame.chunk_id, // finds the source map
  };
}

// Rebuilds the event so only these fields can leave the phone. null = don't send it.
export function cleanEvent(event: CaptureEvent): CaptureEvent | null {
  const all = event.properties ?? {};
  const list = all.$exception_list as unknown as Exception[] | undefined;
  // An ApiError is an answer from the server, not a fault in the app.
  if (event.event !== '$exception' || !list?.length || list[0].type === 'ApiError') return null;
  return {
    uuid: event.uuid, event: event.event, timestamp: event.timestamp,
    properties: {
      $exception_list: list.map(({ type, value, stacktrace, mechanism }) => ({
        type: clean(type),
        value: type === 'SyntaxError' ? 'unreadable text' : clean(value), // it can quote the server's answer
        mechanism: mechanism && {
          type: mechanism.type, handled: mechanism.handled, synthetic: mechanism.synthetic, source: mechanism.source,
          exception_id: mechanism.exception_id, parent_id: mechanism.parent_id,
        },
        stacktrace: stacktrace && { type: 'raw', frames: stacktrace.frames?.map(cleanFrame) },
      })) as unknown as Json,
      $exception_level: all.$exception_level,
      $os_name: all.$os_name, $os_version: all.$os_version, $device_type: all.$device_type,
      $app_version: all.$app_version, $app_build: all.$app_build, $app_namespace: all.$app_namespace,
      $lib: all.$lib, $lib_version: all.$lib_version,
      $process_person_profile: false, $geoip_disable: true,
    },
  };
}
