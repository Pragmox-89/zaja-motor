/** Helpers de formato y utilidades */

export function formatKm(km: number): string {
  if (km >= 1000000) return `${(km / 1000000).toFixed(1)}M`;
  if (km >= 1000) return `${(km / 1000).toFixed(1)}k`.replace('.', ',');
  return km.toLocaleString('es-PE');
}

export function formatDate(ts: number): string {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatDateTime(ts: number): string {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function getInitials(brand: string, model: string): string {
  return (brand[0] || '') + (model[0] || '');
}

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getTaskStatus(
  task: { lastKm: number; intervalKm: number },
  currentKm: number,
  notifySoonKm: number
): 'ok' | 'soon' | 'overdue' {
  const nextKm = task.lastKm + task.intervalKm;
  const kmLeft = nextKm - currentKm;
  if (kmLeft <= 0) return 'overdue';
  if (kmLeft <= notifySoonKm) return 'soon';
  return 'ok';
}

export function getPartStatus(
  part: { installKm: number; intervalKm: number },
  currentKm: number,
  notifySoonKm: number
): 'ok' | 'soon' | 'overdue' {
  const nextKm = part.installKm + part.intervalKm;
  const kmLeft = nextKm - currentKm;
  if (kmLeft <= 0) return 'overdue';
  if (kmLeft <= notifySoonKm) return 'soon';
  return 'ok';
}

export function kmUntil(nextKm: number, currentKm: number): number {
  return Math.max(0, nextKm - currentKm);
}

export function daysUntil(nextDate: number): number {
  return Math.ceil((nextDate - Date.now()) / (24 * 60 * 60 * 1000));
}