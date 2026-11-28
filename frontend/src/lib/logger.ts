type Context = Record<string, unknown>

/**
 * A small console logger (docs/design/09-logging.md). Events are short names such as "api.failed";
 * the context carries the details, including the request ID shared with the server logs.
 * In production builds only warnings and errors are printed.
 */
export const logger = {
  info(event: string, context: Context = {}): void {
    if (import.meta.env.DEV) console.info(event, context)
  },
  warn(event: string, context: Context = {}): void {
    console.warn(event, context)
  },
  error(event: string, context: Context = {}): void {
    console.error(event, context)
  },
}
