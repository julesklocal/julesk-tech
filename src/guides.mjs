// Owl's local knowledge base. Fox quotes the `tips` body verbatim into draft
// replies, so keep anything staff-only out of it.
export const GUIDES = {
  login: {
    label: 'Login & Access',
    title: 'Signing in and password resets',
    tips: [
      'Clear cached credentials: sign out of all sessions and clear cookies for this site, then try again.',
      'Password resets can take a few minutes to apply. Wait 5 minutes and try the new password once more.',
      "Check for a stray space or autofill mismatch in the password field.",
      'If a company single sign-on is configured, use the "Sign in with SSO" link instead of a password.'
    ].join(' ')
  },
  billing: {
    label: 'Account & Billing',
    title: 'Billing and subscription questions',
    tips: [
      'Billing changes (plan upgrades, downgrades, card updates) take effect immediately and are reflected on the next invoice.',
      'A failed payment retries automatically for 7 days before the subscription is paused.',
      'Invoices and receipts are available under Account > Billing > History.'
    ].join(' ')
  },
  performance: {
    label: 'Performance',
    title: 'Slowness and timeouts',
    tips: [
      'Try a hard refresh (Ctrl/Cmd+Shift+R) to rule out a stale cached build.',
      'Large exports or reports can take longer during peak hours; retrying later often resolves it.',
      'If a specific page is slow, note the exact URL and the time it happened so we can check logs for that window.'
    ].join(' ')
  },
  integrations: {
    label: 'Integrations',
    title: 'Connected apps and API issues',
    tips: [
      'Re-authorizing the connection (disconnect, then reconnect) resolves most token-expiry errors.',
      'Check that the integration has not hit a rate limit; these usually clear within an hour.',
      'For API errors, the exact error code and timestamp help us pinpoint the cause quickly.'
    ].join(' ')
  },
  bug: {
    label: 'Bug Report',
    title: 'Reporting unexpected behavior',
    tips: [
      "Thanks for the report — the exact steps to reproduce, the browser/OS, and a screenshot (if possible) help us confirm it quickly.",
      'If this is blocking urgent work, let us know and we will prioritize accordingly.'
    ].join(' ')
  },
  other: {
    label: 'Other',
    title: 'General question',
    tips: 'Thanks for reaching out — we will take a look and follow up here shortly.'
  }
};
