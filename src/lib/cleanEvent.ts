import type { ErrorEvent, StackFrame } from '@sentry/react-native';

function clean(text?: string) {
  return text
    ?.replace(/\b([a-z][a-z\d+.-]*:\/\/)([^\s/?#]*)(?:[/?#][^\s]*)?/gi,
      (_, scheme, host) => scheme + host.slice(host.lastIndexOf('@') + 1))
    .replace(/[^\s<>@]+@[^\s<>@]+/g, '[email]')
    .replace(/[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}/gi, '[uuid]')
    .replace(/(?:\d{1,3}\.){3}\d{1,3}|\+?\(?\d(?:[\s().+-]*\d){5,}/g, '[number]');
}

function cleanFrame(frame: StackFrame): StackFrame {
  return {
    // Metro's canonical bundle paths must match the uploaded source maps.
    filename: frame.filename?.startsWith('app:///') ? frame.filename.split(/[?#]/)[0] : clean(frame.filename),
    function: clean(frame.function), module: clean(frame.module),
    lineno: frame.lineno, colno: frame.colno, in_app: frame.in_app, platform: frame.platform,
  };
}

export function cleanEvent(event: ErrorEvent): ErrorEvent {
  const { device, os, app } = event.contexts ?? {};
  return {
    type: undefined,
    event_id: event.event_id, timestamp: event.timestamp, level: event.level, platform: event.platform,
    environment: event.environment, release: event.release, dist: event.dist, debug_meta: event.debug_meta,
    message: clean(event.message),
    logentry: event.logentry && { message: clean(event.logentry.message) ?? '' },
    exception: event.exception && {
      values: event.exception.values?.map(({ type, value, stacktrace, mechanism }) => ({
        type: clean(type),
        value: type === 'SyntaxError' ? 'unreadable text' : clean(value), // it can quote the server's answer
        stacktrace: stacktrace && { frames: stacktrace.frames?.map(cleanFrame) },
        mechanism: mechanism && { type: mechanism.type, handled: mechanism.handled },
      })),
    },
    contexts: {
      device: device && { family: device.family, model: device.model, arch: device.arch, simulator: device.simulator },
      os: os && { name: os.name, version: os.version, build: os.build },
      app: app && {
        app_name: app.app_name, app_identifier: app.app_identifier, app_version: app.app_version,
        app_build: app.app_build,
      },
    },
  };
}
