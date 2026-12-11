import { z } from "zod";
import { handleForm } from "@/lib/forms";
import { getContent } from "@/lib/content";
import { getDict } from "@/lib/i18n";

const Schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  company: z.string().trim().min(1).max(160),
  position: z.string().trim().min(2).max(120),
  size: z.enum(["", "1-10", "11-50", "51-200", "201-1000", "1000+"]).optional(),
  area: z.string().trim().min(1).max(80),
  tools: z.string().trim().max(300).optional(),
  problem: z.string().trim().min(10).max(5000),
  timeline: z.enum(["", "asap", "1-3m", "3-6m", "exploring"]).optional(),
  locale: z.enum(["en", "az"]).optional(),
  page: z.string().max(200).optional(),
});

/** Project and corporate training enquiries: the main B2B lead form. */
export async function POST(req: Request) {
  return handleForm(req, Schema, async (d) => {
    const lang = d.locale ?? "en";
    const [en, local] = await Promise.all([getContent("en"), getContent(lang)]);
    const f = getDict("en").forms.enquiry;
    const lf = getDict(lang).forms.enquiry;
    const areaIn = (services: typeof en.services, unsure: string) => (d.area === "unsure" ? unsure : (services.find((s) => s.slug === d.area)?.title ?? d.area));
    const area = areaIn(en.services, "Not sure yet");
    const training = d.area === "corporate-training";
    const size = d.size ? f.sizes[d.size] : undefined;
    const timeline = d.timeline ? f.timelines[d.timeline] : undefined;
    const label = training ? "New corporate training enquiry" : "New project enquiry";

    return {
      kind: training ? "training" : "enquiry",
      label,
      subject: `${label}: ${d.company} (${area})`,
      headline: `${d.company} · ${area}`,
      rows: [
        ["Contact", `${d.name}, ${d.position}`],
        ["Email", d.email],
        ["Company", d.company],
        ["Company size", size],
        ["Service", area],
        ["Timeline", timeline],
        ["Current tools", d.tools],
      ],
      blocks: [{ title: "Business problem", body: d.problem }],
      contact: { name: d.name, email: d.email },
      locale: d.locale,
      page: d.page,
      log: { company: d.company, position: d.position, service: area, size, timeline, tools: d.tools, message: d.problem },
      confirm: {
        kind: training ? "training" : "enquiry",
        topic: areaIn(local.services, lf.areaUnsure),
        rows: [
          [lf.fullName, d.name],
          [lf.company, d.company],
          [lf.position, d.position],
          [lf.area, areaIn(local.services, lf.areaUnsure)],
          [lf.size, d.size ? lf.sizes[d.size] : undefined],
          [lf.timeline, d.timeline ? lf.timelines[d.timeline] : undefined],
          [lf.tools, d.tools],
        ],
        blocks: [{ title: lf.problem, body: d.problem }],
      },
    };
  });
}
