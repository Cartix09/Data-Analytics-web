import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireStaffPage } from "@/lib/server/auth";
import { BOOTCAMP_TEXT_SECTIONS } from "@/lib/cms/bootcamp-schema";
import { BootcampSectionEditor } from "@/components/admin/bootcamp/BootcampSectionEditor";

const byKey = (key: string) => BOOTCAMP_TEXT_SECTIONS.find((s) => s.key === key);

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  return { title: `Bootcamp: ${byKey((await params).key)?.title ?? "Page text"}` };
}

export default async function BootcampTextPage({ params }: { params: Promise<{ key: string }> }) {
  const user = await requireStaffPage("content.edit");
  const def = byKey((await params).key);
  if (!def) notFound();
  return (
    <BootcampSectionEditor
      user={user}
      def={def}
      active="/admin/bootcamp/content"
      crumbs={[
        { href: "/admin/bootcamp", label: "Bootcamp 2027" },
        { href: "/admin/bootcamp/content", label: "Page text" },
      ]}
    />
  );
}
