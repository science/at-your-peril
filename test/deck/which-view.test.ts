import { describe, expect, it } from "vitest";
import { because, chooseView, instead, NEEDS, type Card } from "../../tools/deck/src/which-view.ts";

const card = (o: Partial<Card> = {}): Card => ({ webgl2: true, extensions: [...NEEDS], name: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)", ...o });
const processor = card({ name: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)" });

describe("which view of the deck opens (T201)", () => {
  it("is the new one at the plain address, and says nothing of it", () => {
    for (const s of ["", "?view=new", "?quality=low", "?bench"]) expect(chooseView(s, card())).toEqual({ view: "new" });
  });
  it("is the old one when asked for, and says nothing of it", () => {
    expect(chooseView("?view=old", card())).toEqual({ view: "old" });
    expect(chooseView("?view=old&bench=quick", processor)).toEqual({ view: "old" });
  });
  it("is the old one, saying so, where the card lacks what the new one must have, even if the new one was asked for", () => {
    for (const s of ["", "?view=new"]) {
      const c = chooseView(s, card({ extensions: ["OES_texture_float_linear"] }));
      expect(c.view).toBe("old"); expect(c.why).toMatch(/older view/); expect(c.why).toMatch(/EXT_color_buffer_float/);
    }
  });
  it("is the old one, saying so, where the processor would have to draw it; but the new one if it was asked for", () => {
    for (const name of [processor.name, "llvmpipe (LLVM 15.0.7, 256 bits)", "Microsoft Basic Render Driver"]) {
      const c = chooseView("", card({ name }));
      expect(c.view).toBe("old"); expect(c.why).toMatch(/no graphics card/); expect(c.why).toMatch(/\?view=new/);
      for (const s of ["?view=new", "?quality=low"]) expect(chooseView(s, card({ name }))).toEqual({ view: "new" });
    }
  });
  it("takes a card that will not give its name to be a card", () => {
    expect(chooseView("", card({ name: null }))).toEqual({ view: "new" });
  });
  it("is neither without WebGL 2, which both need, and says how to play on", () => {
    for (const s of ["", "?view=old"]) {
      const c = chooseView(s, card({ webgl2: false, extensions: [], name: null }));
      expect(c.view).toBe("none"); expect(c.why).toMatch(/WebGL 2/); expect(c.why).toMatch(/terminal/);
    }
  });
  it("goes over to the old one when the new one fails as it starts, keeping the rest of the address, and says why there", () => {
    expect(instead("?quality=low&bench", "shader")).toBe("?quality=low&bench=&view=old&because=shader");
    expect(instead("?view=new", "lost")).toBe("?view=old&because=lost");
    const c = chooseView(instead("?view=new", "lost"), card());
    expect(c.view).toBe("old"); expect(c.why).toMatch(/older view/); expect(c.why).toBe(because("lost"));
    // Only the page's own reasons are ever shown: not whatever an address says.
    expect(chooseView("?view=old&because=<b>x</b>", card())).toEqual({ view: "old" });
  });
});
