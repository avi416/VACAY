import { notFound } from "next/navigation";

/** Any address that matches no page lands here, so visitors get the site's own "not found" page with its menu. */
export default function Missing() {
  notFound();
}
