import type { TradeCategory } from "@/config/tradeCategories";

/**
 * Example directory listings shown ONLY while the platform backend is not
 * configured or has no visible listings. Always labelled "Example listing"
 * in the UI and excluded at the launch gate (Section 8.1; is_example flag
 * in the DB serves the same purpose for seeded rows).
 */
export interface DirectoryListing {
  id: string;
  business_name: string;
  trade_categories: TradeCategory[];
  service_regions: string[];
  price_band: "$" | "$$" | "$$$";
  licence_status: "unverified" | "self_declared" | "verified";
  rating: number | null;
  review_count: number;
  description: string;
  subscription_tier: "free" | "pro" | "featured";
  is_example: boolean;
}

export const EXAMPLE_TRADES: DirectoryListing[] = [
  {
    id: "example-1",
    business_name: "Canberra Wet Area Renovations",
    trade_categories: ["waterproofer", "tiler"],
    service_regions: ["ACT", "Queanbeyan-Palerang"],
    price_band: "$$",
    licence_status: "self_declared",
    rating: 4.7,
    review_count: 23,
    description: "Bathroom strip-outs to fit-off with certified waterproofing.",
    subscription_tier: "pro",
    is_example: true,
  },
  {
    id: "example-2",
    business_name: "Monaro Plumbing Co",
    trade_categories: ["plumber"],
    service_regions: ["ACT", "Queanbeyan-Palerang"],
    price_band: "$$",
    licence_status: "self_declared",
    rating: 4.9,
    review_count: 41,
    description: "Renovation rough-ins, fit-offs and hot water changeovers.",
    subscription_tier: "featured",
    is_example: true,
  },
  {
    id: "example-3",
    business_name: "Brindabella Carpentry",
    trade_categories: ["carpenter", "builder"],
    service_regions: ["ACT"],
    price_band: "$$$",
    licence_status: "unverified",
    rating: 4.5,
    review_count: 12,
    description: "Decks, pergolas and structural renovation carpentry.",
    subscription_tier: "free",
    is_example: true,
  },
  {
    id: "example-4",
    business_name: "Southside Painting Group",
    trade_categories: ["painter", "plasterer"],
    service_regions: ["ACT", "Queanbeyan-Palerang"],
    price_band: "$",
    licence_status: "self_declared",
    rating: 4.2,
    review_count: 30,
    description: "Interior and exterior repaints, plaster repairs included.",
    subscription_tier: "free",
    is_example: true,
  },
];

export interface SupplierExample {
  id: string;
  store_name: string;
  categories: string[];
  regions: string[];
  price_band: "$" | "$$" | "$$$";
  description: string;
  is_example: boolean;
}

export const EXAMPLE_SUPPLIERS: SupplierExample[] = [
  {
    id: "example-s1",
    store_name: "Fyshwick Tile Warehouse",
    categories: ["tiles", "waterproofing"],
    regions: ["ACT"],
    price_band: "$$",
    description: "Wall and floor tiles, adhesives, membranes and trims.",
    is_example: true,
  },
  {
    id: "example-s2",
    store_name: "Queanbeyan Timber and Hardware",
    categories: ["timber_and_hardware", "paint"],
    regions: ["Queanbeyan-Palerang", "ACT"],
    price_band: "$",
    description: "Structural timber, decking, fixings and trade paint.",
    is_example: true,
  },
  {
    id: "example-s3",
    store_name: "Capital Kitchens and Fixtures",
    categories: ["kitchens", "bathroom_fixtures"],
    regions: ["ACT"],
    price_band: "$$$",
    description: "Cabinetry, benchtops, tapware and sanitaryware showroom.",
    is_example: true,
  },
];
