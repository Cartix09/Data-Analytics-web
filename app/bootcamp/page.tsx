import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BootcampPage } from "@/components/bootcamp/BootcampPage";
import { getBootcamp } from "@/lib/bootcamp/get";
import { bootcampMetadata } from "@/lib/bootcamp/meta";

/** /bootcamp opens in Azerbaijani, whatever language the rest of the site is set to. */
export async function generateMetadata(): Promise<Metadata> {
  return bootcampMetadata(await getBootcamp("az"));
}

export default async function BootcampAz() {
  const data = await getBootcamp("az");
  if (!data.visible) notFound();
  return <BootcampPage data={data} />;
}
