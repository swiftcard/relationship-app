import { describe, it, expect } from "vitest";
import { FOLLOW_UP_COPY, FOLLOW_UP_STATES, followUpState } from "@/lib/lead-followup";
import { isCrmVisibleTag, mergeClientTags, REPLY_PAUSE_TAG } from "@/lib/lead-tags";

const email = { channel: "email", sent_at: null };
const sms = { channel: "sms", sent_at: null };
const { email: E, sms: S } = REPLY_PAUSE_TAG;

describe('"Paused: they replied", from the row itself', () => {
  it.each([
    ["both paused by a reply", [email, sms], ["sms-ok", E, S], "replied"],
    ["only channel paused by a reply", [sms], ["sms-ok", S], "replied"],
    ["the owner already had email off, then they replied", [email, sms], ["sms-ok", "email-paused", S], "replied"],
    ["the owner switched email back on", [email, sms], ["sms-ok", S], "running"],
    ["the owner's own switch", [email], ["email-paused"], "paused"],
    ["nothing left to send", [{ ...sms, sent_at: "2026-12-01" }], [S], "done"],
    ["no follow-up", [], [S], "none"],
    ["running", [email], [], "running"],
  ] as const)("%s", (_name, steps, tags, want) => {
    expect(followUpState([...steps], [...tags])).toBe(want);
  });

  it("is offered in the filter under the words the owner sees", () => {
    expect(FOLLOW_UP_STATES).toContain("replied");
    expect(FOLLOW_UP_COPY.replied.label).toBe("Paused: they replied");
  });
});

describe("the pause is the server's to set and clear", () => {
  it.each([E, S])("%s survives a tag edit, can't be planted by one, and never reaches a CRM", (tag) => {
    expect(mergeClientTags(["vip"], [tag])).toContain(tag);
    expect(mergeClientTags([tag], [])).toEqual([]);
    expect(isCrmVisibleTag(tag)).toBe(false);
  });
});
