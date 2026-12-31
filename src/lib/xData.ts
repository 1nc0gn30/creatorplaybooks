/**
 * CreatorPlaybooks v2.0.0 removed all X/Twitter API dependencies.
 * Kept strictly as a minimal numeric formatter utility so legacy imports never fail.
 */

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}
