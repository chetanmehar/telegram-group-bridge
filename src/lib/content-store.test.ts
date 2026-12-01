import { beforeEach, describe, expect, it } from "vitest";
import { getContent, saveContent, contentAt, publishedContent, resetContentStore, deleteContent, blankContent, contentSchema, contentMediaSchema, renderVariables } from "./content-store";
beforeEach(resetContentStore);
const welcome = () => { const item = contentAt(getContent(), "Welcome"); if (!item) throw new Error("Missing welcome"); return item; };
describe("Content publishing and Mini App", () => {
  it("draft edits do not change the published welcome", () => { saveContent({ ...welcome(), text: "Welcome updated" }); expect(contentAt(getContent(), "Welcome")?.text).toContain("Welcome, {{user_name}}"); });
  it("publishing welcome changes the Mini App source", () => { saveContent({ ...welcome(), text: "नया Welcome Message" }, true); expect(contentAt(getContent(), "Welcome")?.text).toBe("नया Welcome Message"); });
  it("publishing a button link updates the Mini App source", () => { saveContent({ ...welcome(), buttons: [{ text: "Help", url: "https://t.me/AdsFarming_bot?start=help" }] }, true); expect(contentAt(getContent(), "Welcome")?.buttons[0]?.url).toBe("https://t.me/AdsFarming_bot?start=help"); });
  it("disabling a draft keeps published content until confirmed publish", () => { const item = welcome(); saveContent({ ...item, active: false }); expect(contentAt(getContent(), "Welcome")).toBeDefined(); saveContent({ ...item, active: false }, true); expect(contentAt(getContent(), "Welcome")).toBeUndefined(); });
  it("new templates remain drafts until published", () => { const item = { ...blankContent(), id: "new", name: "New", text: "Hello" }; saveContent(item); expect(publishedContent(getContent()).some(c => c.id === "new")).toBe(false); saveContent(item, true); expect(publishedContent(getContent()).some(c => c.id === "new")).toBe(true); });
  it("deleting removes the published preview", () => { deleteContent([welcome().id]); expect(contentAt(getContent(), "Welcome")).toBeUndefined(); });
  it("cannot overwrite an existing placement through a new record", () => { expect(() => saveContent({ ...welcome(), id: "other", name: "Other" }, true)).toThrow("placement already"); });
  it("updates app labels through their named placement", () => { const item = contentAt(getContent(), "Forward Button"); if (!item) throw new Error("Missing label"); saveContent({ ...item, text: "Forward Now" }, true); expect(contentAt(getContent(), "Forward Button")?.text).toBe("Forward Now"); });
});
describe("Content validation", () => {
  it.each(["javascript:alert(1)", "http://example.com", "https://user:password@example.com"])("rejects unsafe button URL %s", url => { expect(contentSchema.safeParse({ ...welcome(), buttons: [{ text: "Open", url }] }).success).toBe(false); });
  it("requires text on a message template", () => { expect(contentSchema.safeParse({ ...welcome(), text: " " }).success).toBe(false); });
  it("rejects unknown variables", () => { expect(contentSchema.safeParse({ ...welcome(), text: "{{secret}}" }).success).toBe(false); });
  it("renders supported dynamic variables with sample or explicit values", () => { expect(renderVariables("Hi {{user_name}}, {{plan_name}}", { user_name: "Rahul" })).toBe("Hi Rahul, Pro"); });
  it("caps labels at 80 characters", () => { expect(contentSchema.safeParse({ ...blankContent("App Text & Labels"), id: "label", name: "Label", text: "x".repeat(81) }).success).toBe(false); });
  it("requires image content for banners", () => { expect(contentSchema.safeParse({ ...blankContent("Banners & Media"), id: "image", name: "Image" }).success).toBe(false); });
  it("rejects files above the local 5 MB image limit", () => { expect(contentMediaSchema.safeParse({ name: "image.png", size: 5 * 1024 * 1024 + 1, mime: "image/png", url: "blob:image", alt: "Image" }).success).toBe(false); });
  it("rejects SVG image uploads", () => { expect(contentMediaSchema.safeParse({ name: "image.svg", size: 100, mime: "image/svg+xml", url: "blob:image", alt: "Image" }).success).toBe(false); });
  it("cannot assign a button set to a message placement", () => { expect(contentSchema.safeParse({ ...welcome(), kind: "Button Templates" }).success).toBe(false); });
});