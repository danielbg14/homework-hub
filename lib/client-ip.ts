/**
 * Resolve client IP for audit logs.
 * Forwarded headers are only trusted behind a known proxy (Vercel or TRUST_PROXY=true).
 */
export function getClientIp(headerList: Headers): string | null {
  const trustProxy =
    process.env.TRUST_PROXY === "true" || process.env.VERCEL === "1";

  if (!trustProxy) {
    return null;
  }

  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || null;
  }

  return headerList.get("x-real-ip");
}
