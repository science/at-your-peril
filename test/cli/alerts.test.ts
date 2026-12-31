/**
 * T145 (the user's request, through the coordinator; docs/design/alerts.md): what is open and wants the captain. An
 * officer's question with its answers; a danger raised and still standing, after a no as before it; the call for orders
 * when the clock has stopped for him. Each with its time and who raised it; the urgent ones marked.
 */
import { describe, expect, it } from "vitest";
import { alertsOf, createSession, execute } from "../../src/cli/session.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { openCouncil } from "../../src/orders/raid-council.ts";
import { closeInquiry, matterOf } from "../../src/orders/officers.ts";
import { noticed } from "../../src/orders/findings.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { engaged, sail } from "../orders/support.ts";

const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;

/** She stands across our bow to rake us (rake-no.test.ts's set-up): the master asks within the minute. */
function raking(): World {
  const w = engaged({ east: -400, south: -120 });
  closeInquiry(w);
  const her = target(w).ship;
  her.heading = 180;
  her.u = 3;
  for (let i = 0; i < 40 && w.officers.inquiry?.kind !== "rake-coming"; i++) sail(w, 1);
  expect(w.officers.inquiry?.kind).toBe("rake-coming");
  return w;
}

describe("alerts: what is open and wants the captain (T145)", () => {
  it("nothing open, no alerts", () => {
    const w = engaged({ south: 3000 });
    closeInquiry(w);
    expect(alertsOf(createSession(w))).toEqual([]);
  });

  it("an officer's question: its time, who asks, his words, its answers; a danger, so urgent", () => {
    const w = raking(), s = createSession(w);
    const [a, ...rest] = alertsOf(s);
    expect(rest.filter((x) => x.kind === "question")).toEqual([]);
    expect(a).toMatchObject({ kind: "question", t: w.officers.inquiry!.at, who: "Master", answers: ["turn away", "hold on"], urgent: true });
    expect(a!.text).toMatch(/(looks to be on course to rake us, sir\.|is raking us across the (bow|stern), sir!) If you intend to close with her/);
  });

  it("told no, the question closes but the danger stays open while it stands, with no answers of its own", () => {
    const w = raking(), s = createSession(w), at = w.officers.inquiry!.at;
    execute(s, "no");
    const all = alertsOf(s);
    expect(all.some((x) => x.kind === "question")).toBe(false);
    const d = all.find((x) => x.kind === "danger");
    expect(d).toMatchObject({ t: at, who: "Master", answers: [], urgent: true });
    expect(d!.text).toMatch(/(within the minute, sir, and rake us\.|is raking us across the (bow|stern), sir!)$/);
  });

  it("the call for orders when the clock has stopped for the captain, with no question open", () => {
    const w = engaged({ south: 3000 });
    closeInquiry(w);
    const s = createSession(w);
    s.clock.paused = true;
    s.clock.interrupt = { t: w.t, type: "Arrived", significance: 2 };
    const [a] = alertsOf(s);
    expect(a).toMatchObject({ kind: "orders", t: w.t, who: "Officer of the watch", text: "Your orders, sir?", urgent: true });
    expect(a!.answers).toContain("resume");
    expect(a!.answers).toContain("belay");
    s.clock.paused = false;
    expect(alertsOf(s)).toEqual([]);
  });

  it("news that wants no order is among them for five minutes, and then no longer, though it be so still (the week played, finding 7)", () => {
    const w = engaged({ south: 3000 }), s = createSession(w), f = noticed("less-than-chart", { grace: 0, facts: { fathoms: "5", chart: "7", paper: "4" }, matter: "here", proposal: null });
    closeInquiry(w);
    w.officers.findings = [{ ...f, since: w.t } as never];
    w.officers.memory[matterOf(w.officers.findings[0]!)] = { kind: "less-than-chart", nature: "danger", at: w.t, goneSince: null } as never;
    expect(alertsOf(s)).toEqual([expect.objectContaining({ kind: "danger", text: expect.stringMatching(/less water than the chart/) })]);
    w.t += 360;
    expect(alertsOf(s)).toEqual([]);
  });

  it("a question that can wait is open but not urgent", () => {
    const w = engaged({ south: 3000 });
    const s = createSession(w);
    w.officers.inquiry = { kind: "spares-below", role: "first-lieutenant", nature: "objective", facts: {}, proposal: { kind: "bend", up: true } as never, at: w.t, matter: "spares" };
    expect(alertsOf(s)[0]).toMatchObject({ kind: "question", urgent: false, who: "First lieutenant" });
    expect(ours(w)).toBeDefined();
  });

  it("the raid's council is a question, answered by a number or by sending them; and so is a thing in the plan that is being changed (T242, P7)", () => {
    const w = raidLevel(1), s = createSession(w);
    openCouncil(w);
    const [a] = alertsOf(s);
    expect(a).toMatchObject({ kind: "question", who: "First lieutenant", urgent: true, answers: ["carry on", "1", "2", "3", "4", "5", "6", "belay"] });
    expect(a!.text).toMatch(/^To take the battery on the cape from the land side, sir: .*\n1\. Who leads: .*\n2\. .*\n3\. Where: .*\n4\. .*\n5\. .*\n6\. .*carronade.*\n.*"carry on" to send them/);
    execute(s, "3");
    expect(alertsOf(s)[0]).toMatchObject({ answers: ["1", "2"], text: expect.stringMatching(/^Where, sir\?\n1\. .*\n2\. /) });
    execute(s, "2"); execute(s, "belay");
    expect(alertsOf(s).filter((x) => x.kind === "question")).toEqual([]);
  });
});
