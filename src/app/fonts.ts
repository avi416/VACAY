import { Google_Sans } from "next/font/google";

// Google Sans (SIL OFL 1.1, fonts/licenses/GoogleSans-OFL.txt), variable 400-700, Hebrew + Latin only.
// next/font downloads the subsets at build time and serves them from /_next/static/media: no runtime call to Google.
// One family for display and text (globals.css --font-display / --font-sans).
export const googleSans = Google_Sans({
  subsets: ["hebrew", "latin"],
  style: "normal",
  variable: "--font-brand",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});
