import { test, expect } from "@playwright/test";
import { builtInBootcampEntries, builtInModuleContents, copyFrom, modulesFromCourse, settingsFrom, statusFrom } from "@/lib/bootcamp/cms";
import { BOOTCAMP_SECTIONS } from "@/lib/cms/bootcamp-schema";
import { moduleDefFor } from "@/lib/cms/course-schema";
import { validateSection } from "@/lib/cms/validate";
import { BOOTCAMP_SETTINGS } from "@/content/bootcamp/settings";
import { az } from "@/content/bootcamp/az";
import { en } from "@/content/bootcamp/en";

/**
 * The editable campaign starts from the built-in copy and offer: stored in
 * the admin panel's shape and read back, nothing may change, and every
 * section must pass its own checks, so publishing it unchanged works.
 * No browser and no server: runs once.
 */
/** An item with no bonus and one with an empty bonus mean the same on the page. */
const plain = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(plain)
    : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v).filter(([k, x]) => !(k === "bonus" && !x)).map(([k, x]) => [k, plain(x)]))
      : v;

test.describe("Bootcamp content mapping", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "chromium-desktop", "Pure checks run once"));

  test("the built-in copy survives storing and reading in both languages", () => {
    const entries = builtInBootcampEntries();
    const { programme: enProg, ...enRest } = en;
    const { programme: azProg, ...azRest } = az;
    const enRead = copyFrom(entries, "en");
    const azRead = copyFrom(entries, "az");
    expect(plain({ ...enRead, programme: undefined })).toEqual(plain({ ...enRest, programme: undefined }));
    expect(plain({ ...azRead, programme: undefined })).toEqual(plain({ ...azRest, programme: undefined }));
    expect({ ...enRead.programme, modules: [] }).toEqual({ ...enProg, modules: [] });
    expect({ ...azRead.programme, modules: [] }).toEqual({ ...azProg, modules: [] });
  });

  test("the built-in offer reads back as the built-in settings, hidden", () => {
    const entries = builtInBootcampEntries();
    expect(statusFrom(entries)).toBe("draft");
    const s = settingsFrom(entries);
    expect(s).toMatchObject({
      regularPrice: BOOTCAMP_SETTINGS.regularPrice,
      currency: BOOTCAMP_SETTINGS.currency,
      early: { enabled: true, price: BOOTCAMP_SETTINGS.early.price, seats: BOOTCAMP_SETTINGS.early.seats },
      bonusEnabled: BOOTCAMP_SETTINGS.bonusEnabled,
      availability: { show: false, taken: 0 },
      contacts: BOOTCAMP_SETTINGS.contacts,
    });
  });

  test("every bootcamp section passes its own checks as built in", () => {
    const entries = builtInBootcampEntries();
    for (const def of BOOTCAMP_SECTIONS) {
      const { errors } = validateSection(def, entries[def.key] ?? {});
      expect(errors, def.key).toEqual([]);
    }
  });

  test("the seven course modules reproduce the programme, and pass the module checks", () => {
    const contents = builtInModuleContents();
    const def = moduleDefFor(BOOTCAMP_SETTINGS.courseSlug);
    for (const c of contents) expect(validateSection(def, c, { dashes: true }).errors).toEqual([]);
    const rows = contents.map((content, i) => ({ id: `m${i}`, status: "draft", position: (i + 1) * 10, content }));
    for (const [lang, copy] of [["en", en], ["az", az]] as const) {
      const mods = modulesFromCourse(rows, lang);
      expect(mods.map(({ id: _id, ...m }) => m)).toEqual(copy.programme.modules);
    }
  });

  test("a module hidden from the page or archived is left out, and the rest are renumbered", () => {
    const contents = builtInModuleContents();
    const rows = contents.map((content, i) => ({ id: `m${i}`, status: i === 2 ? "archived" : "draft", position: i, content: i === 4 ? { ...content, campaign: { ...(content.campaign as object), show: false } } : content }));
    const mods = modulesFromCourse(rows, "en");
    expect(mods.map((m) => m.id)).toEqual(["m0", "m1", "m3", "m5", "m6"]);
    expect(mods.map((m) => m.n)).toEqual([0, 1, 2, 3, 4]);
  });
});
