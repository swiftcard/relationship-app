import { describe, it, expect } from "vitest";
import { cleanSequence, SEQUENCE_LIMITS, type SequenceStep } from "@/lib/follow-up-sequence";

const NOW = new Date("2026-12-17T15:00:00.000Z");
const A = "2026-12-01T12:00:00.000Z";
const SENT = "2026-12-02T18:00:03.000Z";
const step = (day: number, o: Partial<SequenceStep> = {}): SequenceStep => ({ day, time: "10:06", message: `day ${day}`, channel: "email", sent_at: null, anchor: A, ...o });
const ok = (incoming: unknown, stored: unknown = null) => {
  const r = cleanSequence(incoming, stored, NOW);
  if (!r.ok) throw new Error(`refused: ${r.message}`);
  return r.sequence!;
};
const refused = (incoming: unknown, stored: unknown = null) => {
  const r = cleanSequence(incoming, stored, NOW);
  return r.ok ? null : r.message;
};

describe("what has been sent comes only from the saved copy", () => {
  it("an old tab that still shows a step as unsent cannot make it send again", () => {
    const stored = [step(1, { sent_at: SENT }), step(14)];
    expect(ok([step(1), step(14)], stored)).toEqual(stored);
  });

  it("holds when the old tab also rewrote the message", () => {
    const out = ok([step(1, { message: "reworded" })], [step(1, { sent_at: SENT })]);
    expect(out).toEqual([step(1, { message: "reworded", sent_at: SENT })]);
  });

  it("a browser cannot mark a waiting step as sent", () => {
    expect(ok([step(14, { sent_at: SENT, not_sent: "opted_out" })], [step(14)])).toEqual([step(14)]);
  });

  it("keeps why a step did not go", () => {
    const stored = [step(1, { sent_at: SENT, not_sent: "bad_number" })];
    expect(ok([step(1, { message: "again" })], stored)[0]).toMatchObject({ sent_at: SENT, not_sent: "bad_number" });
  });

  it("a sent step that was since removed does not come back as a new one", () => {
    // Another tab pressed Reset; this one still holds the old steps.
    expect(ok([step(1, { sent_at: SENT }), step(3, { channel: "sms" })], []).map((s) => s.day)).toEqual([3]);
  });
});

describe("setting a follow-up up", () => {
  it("a finished cadence set up again starts fresh, on the same days", () => {
    const stored = [step(1, { sent_at: SENT }), step(30, { sent_at: SENT })];
    const again = [step(1, { anchor: NOW.toISOString() }), step(30, { anchor: NOW.toISOString() })];
    expect(ok(again, stored)).toEqual(again);
  });

  it("saving texts beside a finished email cadence does not restart the emails", () => {
    const emails = [step(1, { sent_at: SENT }), step(30, { sent_at: SENT })];
    const texts = [step(1, { channel: "sms", anchor: NOW.toISOString() })];
    expect(ok([...emails, ...texts], emails)).toEqual([...emails, ...texts]);
  });

  it("switching cadence part-way keeps what went out and adds the rest", () => {
    const stored = [step(1, { sent_at: SENT }), step(30)];
    const out = ok([step(1), step(14, { anchor: NOW.toISOString() }), step(28, { anchor: NOW.toISOString() })], stored);
    expect(out.map((s) => [s.day, s.sent_at])).toEqual([[1, SENT], [14, null], [28, null]]);
  });

  it("a start date that isn't one, or is in the future, becomes now", () => {
    for (const anchor of ["soon", undefined, 5 as unknown as string, "2027-06-01T00:00:00.000Z"]) {
      expect(ok([step(1, { anchor })])[0].anchor, String(anchor)).toBe(NOW.toISOString());
    }
  });

  it("stores only the fields a step has", () => {
    expect(ok([{ ...step(1), lead_id: "x", role: "admin" }])).toEqual([step(1)]);
  });

  it("clearing is always allowed", () => {
    expect(ok([], [step(1)])).toEqual([]);
    expect(cleanSequence(null, [step(1)], NOW)).toEqual({ ok: true, sequence: null });
  });
});

describe("shape, number and length", () => {
  it.each([
    ["not a list", "hello"], ["an object", {}], ["a list of words", ["hi"]], ["a null step", [null]],
    ["no day", [{ message: "hi" }]], ["a day in words", [step("1" as never)]], ["half a day", [step(1.5)]],
    ["a day before", [step(-1)]], ["past a year", [step(366)]], ["an unknown channel", [step(1, { channel: "whatsapp" })]],
    ["a message that isn't text", [step(1, { message: 5 as never })]], ["a time that isn't one", [step(1, { time: "noon" })]],
    ["far too many", Array.from({ length: 101 }, (_, i) => step(i))],
  ])("refuses %s", (_name, incoming) => {
    expect(refused(incoming)).toBeTruthy();
  });

  it("names the limit, so the person can fix it", () => {
    expect(refused([step(1, { message: "x".repeat(SEQUENCE_LIMITS.email + 1) })])).toBe("Keep each email under 6,000 characters.");
    expect(refused([step(1, { channel: "sms", message: "x".repeat(1001) })])).toBe("Keep each text under 1,000 characters.");
    expect(refused([step(1, { subject: "x".repeat(201) })])).toBe("Keep each email subject under 200 characters.");
    expect(refused([step(1, { message: "  " })])).toMatch(/needs some text/);
    expect(refused([1, 2, 3, 4, 5, 6].map((d) => step(d)))).toBe("A follow-up can have up to 5 emails.");
    expect(refused([step(2, { channel: "sms" }), step(2, { channel: "sms", message: "b" })])).toBe("Only one text can go out on each day.");
  });

  it("allows the longest cadence on both channels at once", () => {
    const days = [1, 30, 90, 180, 365];
    expect(ok([...days.map((d) => step(d)), ...days.map((d) => step(d, { channel: "sms" }))])).toHaveLength(10);
  });

  it("what was saved before the limits can still be kept or trimmed", () => {
    const old = [1, 2, 3, 4, 5, 6, 7].map((d) => step(d, { message: "x".repeat(7000), anchor: undefined }));
    expect(ok(old, old)).toHaveLength(7);
    expect(ok([...old.slice(0, 6), step(1, { channel: "sms" })], old)).toHaveLength(7);
  });
});
