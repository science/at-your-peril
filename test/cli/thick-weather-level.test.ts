import { describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { clarity, targetOf } from "../../src/orders/clarity.ts";

const runTo = (w: World, minutes: number) => { while (w.t < minutes * 60) stepWorld(w); };
const deck = (w: World, id: string) => clarity(w, ours(w), "deck", targetOf(w, id)!);
const masthead = (w: World, id: string) => clarity(w, ours(w), "masthead", targetOf(w, id)!);

describe("the thick-weather level (the-captains-view.md, CV3)", () => {
  it("opens with No. 1 in sight and the brig beyond everyone's sight", () => {
    const w = thickWeather(1);
    expect(deck(w, "no1")).toBeGreaterThan(0.3);
    expect(masthead(w, "sylphe")).toBe(0);
  });

  it("gives the masthead the brig before the deck, then loses No. 1 in the first bank and finds it again", () => {
    const w = thickWeather(1);
    runTo(w, 2);
    expect(masthead(w, "sylphe")).toBeGreaterThan(0);
    expect(deck(w, "sylphe")).toBe(0);
    runTo(w, 7);
    expect(deck(w, "no1")).toBe(0);
    runTo(w, 15);
    expect(deck(w, "no1")).toBeGreaterThan(0.3);
    expect(deck(w, "sylphe")).toBe(0);
    expect(masthead(w, "sylphe")).toBeGreaterThan(0);
  });

  it("lifts the brig's topsails over the deck's horizon after half an hour, and loses her in the second bank", () => {
    const w = thickWeather(1);
    runTo(w, 40);
    expect(deck(w, "sylphe")).toBeGreaterThan(0);
    runTo(w, 65);
    expect(deck(w, "sylphe")).toBe(0);
    runTo(w, 80);
    expect(deck(w, "sylphe")).toBeGreaterThan(0.1);
  });
});
