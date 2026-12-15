export type StrictTransportSecurity = {
  maxAge: number;
  includeSubDomains?: boolean;
  preload?: boolean;
};

export function createStrictTransportSecurity(
  options: StrictTransportSecurity,
): string;
export function createStrictTransportSecurity(options: true): string;
export function createStrictTransportSecurity(
  options: StrictTransportSecurity | true,
): string;
export function createStrictTransportSecurity(
  options: StrictTransportSecurity | true,
): string {
  if (options === true) {
    options = { maxAge: 15552000, includeSubDomains: true };
  }

  if (!Number.isSafeInteger(options.maxAge) || options.maxAge < 0) {
    throw new RangeError(
      "HSTS maxAge must be a nonnegative safe integer in seconds.",
    );
  }

  let header = `max-age=${options.maxAge}`;

  if (options.includeSubDomains) {
    header += "; includeSubDomains";
  }

  if (options.preload) {
    header += "; preload";
  }

  return header;
}
