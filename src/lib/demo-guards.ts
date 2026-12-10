import { NextRequest, NextResponse } from "next/server";

/**
 * Guards for the public demo. Email alerts are opt-in: they stay off unless
 * ALERT_EMAILS_ENABLED=true, so visitors cannot make the site send email to
 * arbitrary addresses. The rate limiter is per serverless instance, which is
 * enough to stop casual loops but not a distributed attacker.
 */
export function alertEmailsEnabled(): boolean {
  return process.env.ALERT_EMAILS_ENABLED === "true";
}

export const ALERTS_DISABLED_MESSAGE = "Email alerts are turned off in this public demo.";

interface Bucket { count: number; resetAt: number }
const buckets = new Map<string, Bucket>();

export function rateLimit(
  req: NextRequest,
  { limit, windowMs, name }: { limit: number; windowMs: number; name: string }
): NextResponse | null {
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
  const key = `${name}:${ip}`;
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k);
    if (buckets.size > 5000) buckets.clear();
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((bucket.resetAt - now) / 1000)) } }
    );
  }
  return null;
}
