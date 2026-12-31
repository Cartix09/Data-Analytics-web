import type { Metadata } from "next";
import { requireStaffPage } from "@/lib/server/auth";
import { bootcampOfferDef } from "@/lib/cms/bootcamp-schema";
import { BootcampSectionEditor } from "@/components/admin/bootcamp/BootcampSectionEditor";

export const metadata: Metadata = { title: "Bootcamp offer" };

export default async function BootcampOfferPage() {
  const user = await requireStaffPage("content.edit");
  return <BootcampSectionEditor user={user} def={bootcampOfferDef} active="/admin/bootcamp/offer" crumbs={[{ href: "/admin/bootcamp", label: "Bootcamp 2027" }]} />;
}
