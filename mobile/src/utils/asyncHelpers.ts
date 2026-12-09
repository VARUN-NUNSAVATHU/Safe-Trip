/**
 * SafeTrip Async & Telemetry Helpers
 * Demonstrates clean Promises vs callbacks interop, Event Loop microtask scheduling,
 * and hoisted function declarations for telemetry formatting.
 */

export function formatTelemetryTimestamp(dateInput: Date | string | number): string {
  return formatClockInternal(dateInput);
}

// Function declaration hoisted cleanly for helper composition
function formatClockInternal(input: Date | string | number): string {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Converts a standard Node/Browser callback-style operation into a Promise with timeout protection.
 */
export function promisifyWithTimeout<T>(
  executor: (onSuccess: (val: T) => void, onError: (err: unknown) => void) => void,
  timeoutMs = 4000
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`Operation timed out after ${timeoutMs}ms`));
      }
    }, timeoutMs);

    executor(
      (value) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }
      },
      (error) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(error);
        }
      }
    );
  });
}

/**
 * Schedules a non-blocking microtask flush on the JavaScript Event Loop before the next macrotask paint.
 */
export function scheduleMicrotaskFlush(callback: () => void): void {
  if (typeof queueMicrotask === 'function') {
    queueMicrotask(callback);
  } else {
    Promise.resolve().then(callback);
  }
}
