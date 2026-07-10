/**
 * Brand constant (Non-Negotiable 8).
 *
 * The product name is a WORKING TITLE pending trademark clearance
 * (see LAUNCH_BLOCKERS.md). Rebranding the app must be a one-line change:
 * everything user-visible reads from this module.
 */
export const BRAND = {
  name: "ObraCerta",
  tagline: "Plan your renovation with certainty.",
  url: "https://obracerta.example.com", // replace at launch; used in PDF footer growth loop
  supportEmail: "hello@obracerta.example.com",
  colors: {
    navy: "#16233A", // blueprint navy - base
    paper: "#EDEBE3", // paper
    amber: "#C9AA45", // amber - CTA / signature
    concrete: "#5C6B73", // concrete grey
    green: "#3E7D57", // approval green
    error: "#B84A3E", // error
  },
  fonts: {
    display: "Space Grotesk",
    body: "Inter",
    mono: "JetBrains Mono",
  },
} as const;

export type Brand = typeof BRAND;
