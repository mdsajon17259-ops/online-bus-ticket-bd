import type { Booking } from '../types';

const MY_TICKETS_STORAGE_KEY = 'desh_travels_my_tickets_v1';
const MAX_SAVED_TICKETS = 25;

export function getSavedTickets(): Booking[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MY_TICKETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Booking =>
        Boolean(item && typeof item === 'object' && typeof (item as Booking).id === 'string')
    );
  } catch {
    return [];
  }
}

export function saveTicketsToMyTickets(incoming: Booking[]): Booking[] {
  if (typeof window === 'undefined' || incoming.length === 0) {
    return getSavedTickets();
  }

  const existing = getSavedTickets();
  const byId = new Map<string, Booking>();

  // Keep existing entries first, then merge incoming updates preserving trip metadata
  for (const b of existing) {
    if (b?.id) {
      byId.set(b.id, b);
    }
  }

  for (const b of incoming) {
    if (!b?.id) continue;
    const prev = byId.get(b.id);
    byId.set(b.id, {
      ...prev,
      ...b,
      trip: b.trip || prev?.trip,
      payment_method: b.payment_method || prev?.payment_method,
      trx_id: b.trx_id || prev?.trx_id,
    });
  }

  const merged = Array.from(byId.values())
    .sort((a, b) => {
      const ta = new Date(a.created_at).getTime() || 0;
      const tb = new Date(b.created_at).getTime() || 0;
      return tb - ta;
    })
    .slice(0, MAX_SAVED_TICKETS);

  try {
    window.localStorage.setItem(MY_TICKETS_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors inside restricted WebViews
  }

  return merged;
}

export function saveTicketToMyTickets(booking: Booking): Booking[] {
  return saveTicketsToMyTickets([booking]);
}
