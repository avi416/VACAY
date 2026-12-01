import type { Metadata } from "next";

// The admin is never indexed (architecture-E4 §5). This layout is not a security boundary: every action checks the session.
export const metadata: Metadata = {
  title: "ניהול התוכן",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
