"use client";

import { useRouter } from "next/navigation";
import { Uploader } from "../Uploader";

export function LibraryUploader({ bucket, accept, label }: { bucket: "public" | "private"; accept: string; label: string }) {
  const router = useRouter();
  return <Uploader bucket={bucket} accept={accept} label={label} onUploaded={() => router.refresh()} />;
}
