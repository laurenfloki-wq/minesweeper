/**
 * Controlled vocabulary for trade categories, shared between:
 *  - trade_businesses.trade_categories (DB check constraint mirrors this list)
 *  - scope task trade_tags (ScopeSchema)
 *  - checklist trade links and directory filters
 */
export const TRADE_CATEGORIES = [
  "builder",
  "carpenter",
  "plumber",
  "electrician",
  "waterproofer",
  "tiler",
  "painter",
  "plasterer",
  "roofer",
  "concreter",
  "landscaper",
  "fencer",
  "flooring_installer",
  "cabinet_maker",
  "glazier",
  "demolition",
  "pool_builder",
  "hvac",
] as const;

export type TradeCategory = (typeof TRADE_CATEGORIES)[number];

export const PROJECT_TYPES = [
  "bathroom",
  "kitchen",
  "painting",
  "flooring",
  "roof",
  "deck",
  "fence",
  "garage",
  "pool",
  "whole_house",
  "new_build",
  "extension",
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

/** Which trades a project type typically requires; drives match-me and checklist links. */
export const PROJECT_TYPE_TRADES: Record<ProjectType, TradeCategory[]> = {
  bathroom: ["demolition", "plumber", "electrician", "waterproofer", "tiler", "carpenter", "painter", "glazier"],
  kitchen: ["demolition", "cabinet_maker", "plumber", "electrician", "tiler", "carpenter", "painter"],
  painting: ["painter", "plasterer"],
  flooring: ["flooring_installer", "carpenter"],
  roof: ["roofer", "carpenter", "plumber"],
  deck: ["carpenter", "builder", "concreter"],
  fence: ["fencer", "concreter"],
  garage: ["builder", "concreter", "electrician", "carpenter"],
  pool: ["pool_builder", "concreter", "fencer", "electrician", "landscaper"],
  whole_house: ["builder", "demolition", "plumber", "electrician", "carpenter", "plasterer", "tiler", "painter", "flooring_installer"],
  new_build: ["builder", "concreter", "plumber", "electrician", "carpenter", "roofer", "plasterer", "painter"],
  extension: ["builder", "concreter", "carpenter", "plumber", "electrician", "roofer", "plasterer", "painter"],
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  bathroom: "Bathroom",
  kitchen: "Kitchen",
  painting: "Painting",
  flooring: "Flooring",
  roof: "Roof",
  deck: "Deck",
  fence: "Fence",
  garage: "Garage",
  pool: "Pool",
  whole_house: "Whole house",
  new_build: "New build",
  extension: "Extension",
};

export const AU_STATES = ["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"] as const;
export type AuState = (typeof AU_STATES)[number];
