// Contact form labels and option lists, shared by `content/contact.ts` and `lib/whatsapp.ts` (U7a-1: no import cycle).
import { contactTypes } from "./shared";

/** Opening line of every WhatsApp message (DQ4, U7a-2); the only copy. */
export const whatsappGreeting = "שלום VACAY, אשמח לקבל פרטים על חופשה או קרוז.";

/**
 * `label` is the form label; `messageLabel` the label in the WhatsApp message (CNT-3, copy-fixes-E1 §3.1).
 * `emptyOption`: the neutral first option of a select, value "", never in the message (CNT-3 §3.3, replaces U7b-2).
 */
export const contactFields = {
  name: { label: "שם מלא", messageLabel: "שם", placeholder: "ישראל ישראלי" },
  phone: { label: "טלפון / וואטסאפ", messageLabel: "טלפון", placeholder: "050-1234567" },
  email: { label: "דוא״ל", messageLabel: "דוא״ל", placeholder: "name@example.com" },
  type: { label: "מה תרצו לתכנן?", messageLabel: "סוג החופשה", emptyOption: "בחרו סוג חופשה", options: contactTypes },
  topic: { label: "יעד או סגנון מועדף", messageLabel: "יעד או סגנון", placeholder: "למשל, יוון או חופשת סקי" },
  passengers: { label: "מספר נוסעים", messageLabel: "מספר נוסעים", placeholder: "2" },
  party: { label: "הרכב הנוסעים", messageLabel: "הרכב הנוסעים", placeholder: "למשל, זוג ושני ילדים בני 6 ו־10" },
  when: { label: "מועד מועדף", messageLabel: "תאריכים", placeholder: "חודש או טווח תאריכים" },
  flex: { label: "גמישות בתאריכים", messageLabel: "גמישות בתאריכים", emptyOption: "בחרו אפשרות", options: ["טרם החלטנו", "כן", "לא"] },
  notes: { label: "בקשות מיוחדות", messageLabel: "בקשות מיוחדות", placeholder: "מה חשוב לכם בחופשה?" },
  port: { label: "נמל יציאה או עיר בטיול", messageLabel: "נמל יציאה או עיר בטיול", placeholder: "למשל, ברצלונה" },
  cabin: { label: "העדפה לחדר", messageLabel: "חדר מועדף", emptyOption: "בחרו העדפה", options: ["פתוחים להמלצות", "חדר פנימי", "חלון לים", "מרפסת", "סוויטה"] },
} as const;
