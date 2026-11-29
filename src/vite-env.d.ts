/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BUSINESS_PHONE?: string;
  readonly VITE_BUSINESS_WHATSAPP?: string;
  readonly VITE_BUSINESS_EMAIL?: string;
  readonly VITE_BUSINESS_ADDRESS?: string;
  readonly VITE_BUSINESS_UPI_ID?: string;
  readonly VITE_BUSINESS_UPI_NAME?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_SHOW_TESTIMONIALS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
