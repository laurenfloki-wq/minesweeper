import type { ProjectType } from "../tradeCategories";
import {
  type WizardConfig,
  type WizardQuestion,
  FINISH_LEVEL_QUESTION,
  TIMELINE_QUESTION,
  BUDGET_CEILING_QUESTION,
  NOTES_QUESTION,
} from "./types";

const common: WizardQuestion[] = [FINISH_LEVEL_QUESTION, TIMELINE_QUESTION, BUDGET_CEILING_QUESTION, NOTES_QUESTION];

const layoutChange: WizardQuestion = {
  id: "layout_change",
  label: "Are you changing the layout (moving fixtures or walls)?",
  kind: "boolean",
  required: true,
};

const rooms = (label: string, max = 20): WizardQuestion => ({
  id: "rooms",
  label,
  kind: "number",
  unit: "rooms",
  min: 1,
  max,
  required: true,
});

/**
 * Per-project-type question sets (Section 6.1). Area questions are optional
 * where the measurement tool provides measured sections; if both exist, the
 * measured total wins (see estimator input assembly).
 */
export const WIZARDS: Record<ProjectType, WizardConfig> = {
  bathroom: {
    questions: [
      layoutChange,
      { id: "wet_area_items", label: "Which of these are included?", help: "Pick the closest match; you can edit the scope after generation.", kind: "select", options: [
        { value: "shower_only", label: "Shower, vanity, toilet" },
        { value: "shower_bath", label: "Shower, bath, vanity, toilet" },
        { value: "ensuite", label: "Compact ensuite" },
      ], required: true },
      { id: "area_m2", label: "Approximate floor area (or use the measuring tool)", kind: "number", unit: "m2", min: 1, max: 50, required: false },
      ...common,
    ],
  },
  kitchen: {
    questions: [
      layoutChange,
      { id: "benchtop", label: "Benchtop preference", kind: "select", options: [
        { value: "laminate", label: "Laminate" },
        { value: "stone", label: "Engineered or natural stone" },
        { value: "timber", label: "Timber" },
      ], required: true },
      { id: "area_m2", label: "Approximate kitchen area (or use the measuring tool)", kind: "number", unit: "m2", min: 3, max: 80, required: false },
      ...common,
    ],
  },
  painting: {
    questions: [
      { id: "scope_extent", label: "What are you painting?", kind: "select", options: [
        { value: "interior", label: "Interior only" },
        { value: "exterior", label: "Exterior only" },
        { value: "both", label: "Interior and exterior" },
      ], required: true },
      rooms("How many rooms (interior)?"),
      { id: "area_m2", label: "Approximate wall area if known (or use the measuring tool)", kind: "number", unit: "m2", min: 5, max: 2000, required: false },
      ...common,
    ],
  },
  flooring: {
    questions: [
      { id: "material", label: "Flooring type", kind: "select", options: [
        { value: "hybrid", label: "Hybrid / laminate" },
        { value: "engineered_timber", label: "Engineered timber" },
        { value: "carpet", label: "Carpet" },
        { value: "tiles", label: "Tiles" },
      ], required: true },
      { id: "area_m2", label: "Approximate floor area (or use the measuring tool)", kind: "number", unit: "m2", min: 5, max: 1000, required: false },
      ...common,
    ],
  },
  roof: {
    questions: [
      { id: "material", label: "New roof material", kind: "select", options: [
        { value: "metal", label: "Metal (Colorbond or similar)" },
        { value: "tile", label: "Concrete or terracotta tile" },
      ], required: true },
      { id: "area_m2", label: "Approximate roof area if known", kind: "number", unit: "m2", min: 20, max: 1500, required: false },
      { id: "storeys", label: "How many storeys is the house?", kind: "number", unit: "storeys", min: 1, max: 4, required: true },
      ...common,
    ],
  },
  deck: {
    questions: [
      { id: "material", label: "Decking material", kind: "select", options: [
        { value: "treated_pine", label: "Treated pine" },
        { value: "hardwood", label: "Hardwood" },
        { value: "composite", label: "Composite" },
      ], required: true },
      { id: "area_m2", label: "Deck area (or use the measuring tool)", kind: "number", unit: "m2", min: 4, max: 300, required: false },
      { id: "elevated", label: "Is the deck more than 1 metre off the ground?", kind: "boolean", required: true },
      ...common,
    ],
  },
  fence: {
    questions: [
      { id: "material", label: "Fence type", kind: "select", options: [
        { value: "timber_paling", label: "Timber paling" },
        { value: "colorbond", label: "Colorbond" },
        { value: "picket", label: "Timber picket" },
      ], required: true },
      { id: "length_m", label: "Approximate fence length", kind: "number", unit: "lm", min: 1, max: 2000, required: true },
      { id: "shared_boundary", label: "Is any of it a shared boundary fence?", kind: "boolean", required: true },
      ...common,
    ],
  },
  garage: {
    questions: [
      { id: "bays", label: "How many car bays?", kind: "number", unit: "bays", min: 1, max: 6, required: true },
      { id: "area_m2", label: "Approximate footprint (or use the measuring tool)", kind: "number", unit: "m2", min: 12, max: 400, required: false },
      ...common,
    ],
  },
  pool: {
    questions: [
      { id: "pool_type", label: "Pool type", kind: "select", options: [
        { value: "fibreglass", label: "Fibreglass" },
        { value: "concrete", label: "Concrete" },
      ], required: true },
      { id: "area_m2", label: "Approximate pool surface area", kind: "number", unit: "m2", min: 8, max: 200, required: false },
      ...common,
    ],
  },
  whole_house: {
    questions: [
      { id: "bedrooms", label: "How many bedrooms?", kind: "number", unit: "bedrooms", min: 1, max: 10, required: true },
      { id: "structural", label: "Does it involve structural changes (removing walls)?", kind: "boolean", required: true },
      { id: "area_m2", label: "Approximate internal floor area (or use the measuring tool)", kind: "number", unit: "m2", min: 40, max: 1500, required: false },
      ...common,
    ],
  },
  new_build: {
    questions: [
      { id: "bedrooms", label: "How many bedrooms?", kind: "number", unit: "bedrooms", min: 1, max: 10, required: true },
      { id: "storeys", label: "How many storeys?", kind: "number", unit: "storeys", min: 1, max: 3, required: true },
      { id: "area_m2", label: "Approximate floor area", kind: "number", unit: "m2", min: 60, max: 1500, required: false },
      ...common,
    ],
  },
  extension: {
    questions: [
      { id: "area_m2", label: "Approximate extension floor area (or use the measuring tool)", kind: "number", unit: "m2", min: 6, max: 500, required: false },
      { id: "storeys", label: "Ground floor or second storey?", kind: "select", options: [
        { value: "ground", label: "Ground floor extension" },
        { value: "second", label: "Second storey addition" },
      ], required: true },
      { id: "wet_areas", label: "Does it include a new bathroom or kitchen?", kind: "boolean", required: true },
      ...common,
    ],
  },
};
