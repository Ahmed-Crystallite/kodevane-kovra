// Sentry is opt-in: set SENTRY_DSN (server) / NEXT_PUBLIC_SENTRY_DSN (browser) to enable it.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: !!dsn,

  integrations: [
    // Traces AI SDK calls; prompts/outputs are only recorded when explicitly allowed
    Sentry.vercelAIIntegration({
      recordInputs: process.env.SENTRY_RECORD_AI === "true",
      recordOutputs: process.env.SENTRY_RECORD_AI === "true",
    }),
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
  ],

  tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.2),
  sendDefaultPii: false,
  enableLogs: true,
  debug: false,
});
