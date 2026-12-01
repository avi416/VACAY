import {
  Anchor, Award, Baby, BedDouble, Building2, Bus, CalendarDays, Car, Compass, Flower2, Gem, Globe, Headset, Heart, Hotel, Map as MapIcon,
  Mountain, Music, Plane, ShieldCheck, Ship, Snowflake, Sparkles, Tickets, TreePalm, Users, type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/lib/content/model";

const icons: Record<IconName, LucideIcon> = {
  plane: Plane, ship: Ship, hotel: BedDouble, car: Car, bus: Bus, ticket: Tickets, snow: Snowflake, palm: TreePalm,
  mountain: Mountain, city: Building2, heart: Heart, users: Users, family: Baby, gem: Gem, spa: Flower2,
  shield: ShieldCheck, compass: Compass, anchor: Anchor, headset: Headset, sparkles: Sparkles, map: MapIcon,
  calendar: CalendarDays, music: Music, globe: Globe, award: Award, building: Hotel,
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const Glyph = icons[name] ?? Sparkles;
  return <Glyph aria-hidden="true" strokeWidth={1.75} className={className} />;
}

const brandPaths = {
  whatsapp: "M12.04 2a9.9 9.9 0 0 0-8.5 15.02L2 22l5.13-1.5A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.2 15.03l-.3-.18-3 .88.9-2.93-.2-.32A8.1 8.1 0 0 1 12.04 3.8Zm-3.5 4.1c-.2 0-.5.07-.76.36-.26.28-1 1-1 2.4s1.03 2.8 1.17 2.99c.14.19 2 3.17 4.92 4.32 2.43.96 2.92.77 3.45.72.53-.05 1.7-.7 1.94-1.37.24-.67.24-1.25.17-1.37-.07-.12-.26-.19-.55-.33-.29-.14-1.7-.84-1.96-.94-.26-.1-.45-.14-.64.14-.19.29-.74.94-.9 1.13-.17.19-.33.21-.62.07-.29-.14-1.22-.45-2.32-1.43a8.7 8.7 0 0 1-1.6-2c-.17-.29-.02-.44.12-.59.13-.13.29-.33.43-.5.14-.17.19-.29.29-.48.1-.19.05-.36-.02-.5-.07-.14-.63-1.56-.88-2.13-.22-.52-.45-.45-.62-.46l-.53-.01Z",
  instagram: "M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23a3.7 3.7 0 0 1-.9 1.38c-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2Zm0 4.86a4.94 4.94 0 1 0 0 9.88 4.94 4.94 0 0 0 0-9.88Zm0 1.8a3.14 3.14 0 1 1 0 6.28 3.14 3.14 0 0 1 0-6.28Zm5.2-3.16a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z",
  facebook: "M13.5 21.9v-8h2.7l.4-3.1h-3.1V8.8c0-.9.25-1.5 1.54-1.5h1.65V4.52c-.29-.04-1.27-.12-2.4-.12-2.38 0-4 1.45-4 4.11v2.29H7.6v3.1h2.7v8h3.2Z",
  tiktok: "M16.6 2h-3.1v13.4a2.6 2.6 0 1 1-2.6-2.6c.26 0 .5.04.74.1V9.7a5.7 5.7 0 1 0 5 5.7V8.5a7.3 7.3 0 0 0 4.2 1.33V6.74A4.24 4.24 0 0 1 16.6 2Z",
};

export function BrandIcon({ name, className }: { name: keyof typeof brandPaths; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={className}><path d={brandPaths[name]} /></svg>;
}
