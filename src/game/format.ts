export function fmt(n: number) {
  if (!Number.isFinite(n)) return "0";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}m`;
  if (abs >= 10_000) return `${sign}${(abs / 1_000).toFixed(1)}k`;
  return sign + Math.floor(abs).toLocaleString("en-US");
}

export function fmtSigned(n: number) {
  if (n > 0.5) return `+${fmt(n)}`;
  if (n < -0.5) return fmt(n);
  return "0";
}

export function perMin(n: number) {
  const v = n * 60;
  const sign = v > 0 ? "+" : "";
  return `${sign}${fmt(v)}`;
}

export function fmtDuration(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  if (s < 90) return `${s} seconds`;
  const m = Math.round(s / 60);
  if (m < 90) return `${m} minutes`;
  return `${(s / 3600).toFixed(1)} hours`;
}

export function riskWord(risk: number) {
  if (risk < 0.16) return "Low risk";
  if (risk < 0.28) return "Medium risk";
  return "High risk";
}
