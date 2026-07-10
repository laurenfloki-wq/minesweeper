import type { ProjectType } from "@/config/tradeCategories";

/**
 * Materials v1-light (Module M5): a shopping list derived deterministically
 * from the project type and measurements, with quantity math and wastage
 * factors. No pricing claims, no checkout, no inventory (Section 15).
 * Items carry a supplier category so the UI can link to supplier listings
 * by category match.
 */
export interface ShoppingListItem {
  name: string;
  quantity: number;
  unit: string;
  note: string;
  supplier_category: string;
}

export const TILE_WASTAGE = 0.1;
export const FLOORING_WASTAGE = 0.08;
export const PAINT_COVERAGE_M2_PER_L = 12; // two-coat effective coverage

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function deriveShoppingList(projectType: ProjectType, areaM2: number | undefined, lengthLm?: number): ShoppingListItem[] {
  const area = areaM2 !== undefined && areaM2 > 0 ? areaM2 : undefined;
  const items: ShoppingListItem[] = [];

  switch (projectType) {
    case "bathroom": {
      const floor = area ?? 8;
      const wallFactor = 3; // indicative wall-to-floor tiled area ratio
      items.push(
        { name: "Floor tiles", quantity: round1(floor * (1 + TILE_WASTAGE)), unit: "m2", note: `${floor.toFixed(1)} m2 plus ${TILE_WASTAGE * 100}% wastage`, supplier_category: "tiles" },
        { name: "Wall tiles", quantity: round1(floor * wallFactor * (1 + TILE_WASTAGE)), unit: "m2", note: "indicative wall area at 3x floor area plus wastage", supplier_category: "tiles" },
        { name: "Waterproofing membrane kit", quantity: 1, unit: "kit", note: "sized to wet area; applicator confirms coverage", supplier_category: "waterproofing" },
        { name: "Tile adhesive and grout", quantity: Math.max(1, Math.ceil((floor * (1 + wallFactor)) / 5)), unit: "bags", note: "approx one bag per 5 m2", supplier_category: "tiles" },
        { name: "Vanity, tapware, toilet, accessories", quantity: 1, unit: "set", note: "per your finish selections", supplier_category: "bathroom_fixtures" },
      );
      break;
    }
    case "kitchen": {
      items.push(
        { name: "Cabinetry (per design)", quantity: 1, unit: "set", note: "from cabinet maker or flat pack supplier", supplier_category: "kitchens" },
        { name: "Benchtop", quantity: 1, unit: "set", note: "templated after carcass install", supplier_category: "kitchens" },
        { name: "Splashback material", quantity: round1((area ?? 12) * 0.25 * (1 + TILE_WASTAGE)), unit: "m2", note: "indicative splashback area plus wastage", supplier_category: "tiles" },
        { name: "Sink and tapware", quantity: 1, unit: "set", note: "confirm cut-out with benchtop fabricator", supplier_category: "kitchens" },
      );
      break;
    }
    case "painting": {
      const wallArea = area ?? 100;
      items.push(
        { name: "Interior paint (walls)", quantity: Math.max(1, Math.ceil(wallArea / PAINT_COVERAGE_M2_PER_L)), unit: "L", note: `two coats over ${wallArea.toFixed(0)} m2 at ${PAINT_COVERAGE_M2_PER_L} m2/L`, supplier_category: "paint" },
        { name: "Undercoat/primer", quantity: Math.max(1, Math.ceil(wallArea / (PAINT_COVERAGE_M2_PER_L * 2))), unit: "L", note: "one coat where needed", supplier_category: "paint" },
        { name: "Preparation sundries", quantity: 1, unit: "kit", note: "filler, tape, drop sheets, sandpaper", supplier_category: "paint" },
      );
      break;
    }
    case "flooring": {
      const floor = area ?? 20;
      items.push(
        { name: "Floor covering", quantity: round1(floor * (1 + FLOORING_WASTAGE)), unit: "m2", note: `${floor.toFixed(1)} m2 plus ${FLOORING_WASTAGE * 100}% wastage`, supplier_category: "flooring" },
        { name: "Underlay", quantity: round1(floor), unit: "m2", note: "product-dependent", supplier_category: "flooring" },
        { name: "Trims and scotia", quantity: round1(Math.sqrt(floor) * 4), unit: "lm", note: "indicative perimeter", supplier_category: "flooring" },
      );
      break;
    }
    case "fence": {
      const length = lengthLm ?? 20;
      items.push(
        { name: "Fence posts", quantity: Math.ceil(length / 2.4) + 1, unit: "posts", note: "2.4 m bays", supplier_category: "timber_and_hardware" },
        { name: "Rails and infill", quantity: round1(length), unit: "lm", note: "per selected style", supplier_category: "timber_and_hardware" },
        { name: "Concrete (post mix)", quantity: Math.ceil(length / 2.4) + 1, unit: "bags", note: "approx one bag per post", supplier_category: "timber_and_hardware" },
      );
      break;
    }
    case "deck": {
      const deckArea = area ?? 15;
      items.push(
        { name: "Decking boards", quantity: round1(deckArea * (1 + TILE_WASTAGE)), unit: "m2", note: "plus 10% wastage/offcuts", supplier_category: "timber_and_hardware" },
        { name: "Subframe timber and hardware", quantity: 1, unit: "set", note: "per span tables for your joist layout", supplier_category: "timber_and_hardware" },
        { name: "Decking oil or stain", quantity: Math.max(1, Math.ceil(deckArea / 8)), unit: "L", note: "two coats", supplier_category: "paint" },
      );
      break;
    }
    default: {
      items.push({
        name: "Materials per trade quotes",
        quantity: 1,
        unit: "lot",
        note: "For this project type, materials are best itemised by the quoting trades against your scope.",
        supplier_category: "general",
      });
    }
  }
  return items;
}
