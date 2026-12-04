// Sentry is opt-in: set SENTRY_DSN / NEXT_PUBLIC_SENTRY_DSN to enable it.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: !!dsn,
  integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
  tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.2),
  enableLogs: true,
  debug: false,
});
