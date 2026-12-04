export function buildContentSecurityPolicy(options: {
  nonce: string;
  isProduction: boolean;
}) {
  const { nonce, isProduction } = options;

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    // Nonce + strict-dynamic replaces 'unsafe-inline' for scripts.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${
      isProduction ? "" : " 'unsafe-eval'"
    }`,
    // Inline styles remain for CSS compatibility (next/font, component styles).
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "manifest-src 'self'",
  ].join("; ");
}
