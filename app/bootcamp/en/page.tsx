import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BootcampPage } from "@/components/bootcamp/BootcampPage";
import { getBootcamp } from "@/lib/bootcamp/get";
import { bootcampMetadata } from "@/lib/bootcamp/meta";

export async function generateMetadata(): Promise<Metadata> {
  return bootcampMetadata(await getBootcamp("en"));
}

export default async function BootcampEn() {
  const data = await getBootcamp("en");
  if (!data.visible) notFound();
  return <BootcampPage data={data} />;
}
