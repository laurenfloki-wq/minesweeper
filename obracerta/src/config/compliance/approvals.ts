import type { ProjectType } from "../tradeCategories";

/**
 * Static per-project-type approvals panel (Section 11). Always phrased as
 * "may require - check with your council/certifier". Never presented as
 * advice that work is compliant or approved. Never LLM-generated.
 */
export const APPROVALS_NOTES: Record<ProjectType, string> = {
  bathroom:
    "Like-for-like bathroom renovations often proceed without development approval, but waterproofing must be done or certified by a licensed person, and moving plumbing or walls may require approval - check with your council or a private certifier.",
  kitchen:
    "Cosmetic kitchen renovations usually do not need approval, but structural changes (removing walls) or relocating gas and plumbing may require approval - check with your council or certifier.",
  painting:
    "Interior and most exterior painting does not normally need approval, but heritage-listed properties and some strata schemes have restrictions - check before you start.",
  flooring:
    "Replacing floor coverings does not normally need approval; structural subfloor work may - check with your council or certifier. Strata buildings often have acoustic requirements for hard flooring.",
  roof: "Like-for-like reroofing may be exempt development in many areas, but changing roof form, height or materials may require approval - check with your council or certifier.",
  deck: "Decks above a certain height or size commonly require development approval or a complying development certificate - check thresholds with your council or certifier before building.",
  fence: "Boundary fences are regulated by height and material rules that vary by state and council, and shared fences involve neighbour notification obligations - check local rules.",
  garage:
    "Garages and carports usually require approval unless they meet exempt development standards for size and siting - check with your council or certifier.",
  pool: "Swimming pools require approval in all states, and pool barriers/fencing must be certified and registered - check requirements with your council or certifier before excavating.",
  whole_house:
    "Whole-house renovations almost always require development approval or a complying development certificate, and structural work must be designed and certified - engage your council or a private certifier early.",
  new_build:
    "New dwellings require development approval or a complying development certificate, construction certification, and mandatory inspections - engage a certifier before any work starts.",
  extension:
    "Extensions almost always require development approval or a complying development certificate, plus structural design and certification - engage your council or a private certifier early.",
};
