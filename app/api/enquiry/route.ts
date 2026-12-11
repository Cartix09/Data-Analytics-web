import { z } from "zod";
import { handleForm, lines } from "@/lib/forms";
import { getContent } from "@/lib/content";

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

export async function POST(req: Request) {
  const services = (await getContent("en")).services;
  return handleForm(req, Schema, "enquiry", (d) => {
    const area = d.area === "unsure" ? "Not sure yet" : (services.find((s) => s.slug === d.area)?.title ?? d.area);
    return {
      subject: `[ANLYTICS] Project enquiry: ${d.company} (${area})`,
      replyTo: d.email,
      text:
        lines([
          ["Name", d.name],
          ["Email", d.email],
          ["Company", d.company],
          ["Position", d.position],
          ["Company size", d.size],
          ["Area of interest", area],
          ["Current tools", d.tools],
          ["Timeline", d.timeline],
          ["Language", d.locale],
          ["Sent from", d.page],
        ]) + `\n\n${d.problem}`,
    };
  });
}
