/** How to reach whoever runs this library, from company/settings.ts. */
import { settings } from "@/lib/settings";

const host = new URL(settings.url).host;

/** Where every "get in touch" button goes: a plain mailto, no form. Undefined when there is no address. */
export const CONTACT_URL = settings.contactEmail && `mailto:${settings.contactEmail}?subject=${encodeURIComponent(`Project enquiry from ${host}`)}`;
