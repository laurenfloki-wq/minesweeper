import { describe, expect, it } from "vitest";
import { deriveShoppingList, TILE_WASTAGE } from "@/lib/materials/shoppingList";
import { PROJECT_TYPES } from "@/config/tradeCategories";

describe("shopping list derivation (Module M5)", () => {
  it("applies tile wastage math from measurements", () => {
    const list = deriveShoppingList("bathroom", 10);
    const floorTiles = list.find((i) => i.name === "Floor tiles");
    expect(floorTiles?.quantity).toBeCloseTo(10 * (1 + TILE_WASTAGE));
    expect(floorTiles?.unit).toBe("m2");
  });

  it("computes paint litres from wall area", () => {
    const list = deriveShoppingList("painting", 120);
    const paint = list.find((i) => i.name.includes("Interior paint"));
    expect(paint?.quantity).toBe(10);
  });

  it("computes fence posts from length", () => {
    const list = deriveShoppingList("fence", undefined, 24);
    const posts = list.find((i) => i.name === "Fence posts");
    expect(posts?.quantity).toBe(11);
  });

  it("returns a non-empty, category-linked list for every project type", () => {
    for (const type of PROJECT_TYPES) {
      const list = deriveShoppingList(type, 20, 20);
      expect(list.length).toBeGreaterThanOrEqual(1);
      for (const item of list) {
        expect(item.supplier_category.length).toBeGreaterThan(0);
        expect(item.quantity).toBeGreaterThan(0);
      }
    }
  });

  it("makes no pricing claims", () => {
    for (const type of PROJECT_TYPES) {
      for (const item of deriveShoppingList(type, 20, 20)) {
        expect(item.note).not.toMatch(/\$\d/);
      }
    }
  });
});
