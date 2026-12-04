// Sentry is opt-in: set NEXT_PUBLIC_SENTRY_DSN to enable it in the browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: !!dsn,
  // Session replay records the screen; only on errors, and only when Sentry is on
  integrations: dsn ? [Sentry.replayIntegration()] : [],
  tracesSampleRate: 0.2,
  enableLogs: true,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: dsn ? 1.0 : 0,
  debug: false,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
