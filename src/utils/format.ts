export function formatBearDecimal(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `B ${safe.toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatBearCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `B ${safe.toLocaleString('id-ID', {
    maximumFractionDigits: 2,
  })}`;
}

export function formatIdr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function formatPaidTimestamp(iso: string | null | undefined): string {
  if (!iso) {
    return new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
