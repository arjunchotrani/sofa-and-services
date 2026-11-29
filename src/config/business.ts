/**
 * Public business details. Values come from VITE_* variables in `.env`
 * (see .env.example) so real contact details never need to be hard-coded.
 * Anything left empty is hidden on the site.
 */
const env = import.meta.env;
const clean = (v: string | undefined) => (v ?? '').trim();

export const BUSINESS = {
  name: 'Amardeep Cleaning & Service',
  phone: clean(env.VITE_BUSINESS_PHONE),
  whatsapp: clean(env.VITE_BUSINESS_WHATSAPP).replace(/\D/g, ''),
  email: clean(env.VITE_BUSINESS_EMAIL),
  address: clean(env.VITE_BUSINESS_ADDRESS),
  upiId: clean(env.VITE_BUSINESS_UPI_ID),
  upiName: clean(env.VITE_BUSINESS_UPI_NAME) || 'Amardeep Cleaning & Service',
  hours: 'Daily slots: 08:00 AM – 06:00 PM',
};

export const SHOW_TESTIMONIALS = env.VITE_SHOW_TESTIMONIALS === 'true';

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export function whatsappHref(text: string): string | null {
  if (!BUSINESS.whatsapp) return null;
  return `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}`;
}

/** Standard UPI deep link (NPCI spec) — works when scanned or tapped on a phone. */
export function upiPayUri(amount: number, note: string): string | null {
  if (!BUSINESS.upiId) return null;
  const params = new URLSearchParams({
    pa: BUSINESS.upiId,
    pn: BUSINESS.upiName,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: note.slice(0, 50),
  });
  return `upi://pay?${params.toString()}`;
}
