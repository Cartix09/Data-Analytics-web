import type { Metadata } from "next";
import Link from "@/components/ui/DynamicLink";
import { Archive, FileSpreadsheet, FileText, Film, ImageIcon, X } from "lucide-react";
import { requireStaffPage } from "@/lib/server/auth";
import { can } from "@/lib/auth/roles";
import { all, first } from "@/lib/server/db";
import { acceptFor, mediaUsage, type MediaRow } from "@/lib/server/media";
import { publicMediaUrl } from "@/lib/cms/store";
import { likeParam } from "@/lib/server/students-admin";
import { removeMedia, updateMedia } from "@/app/admin/actions/media";
import { LibraryUploader } from "@/components/admin/media/LibraryUploader";
import { ActionButton, ActionForm, FilterSelect, SearchBox, SubmitButton, TextInput } from "@/components/admin/client";
import { Card, EmptyState, FieldRow, LinkButton, PageHeader, Pagination, fmtBytes, fmtDate } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Media library" };

const PAGE = 48;
type SP = { tab?: string; q?: string; kind?: string; item?: string; page?: string };

const KIND_LABEL: Record<string, string> = { image: "Images", video: "Videos", pdf: "PDF", spreadsheet: "Spreadsheets", powerbi: "Power BI", data: "Data files", archive: "ZIP archives", document: "Documents" };

function Icon({ kind }: { kind: string }) {
  const cls = "h-7 w-7 text-fg-subtle";
  if (kind === "video") return <Film className={cls} aria-hidden />;
  if (kind === "image") return <ImageIcon className={cls} aria-hidden />;
  if (kind === "spreadsheet" || kind === "data" || kind === "powerbi") return <FileSpreadsheet className={cls} aria-hidden />;
  if (kind === "archive") return <Archive className={cls} aria-hidden />;
  return <FileText className={cls} aria-hidden />;
}

export default async function MediaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaffPage("media.manage");
  const sp = await searchParams;
  const courseFiles = can(user.role, "courses.edit");
  const bucket = sp.tab === "course" && courseFiles ? "private" : "public";
  const page = Math.max(1, Number(sp.page) || 1);
  const where = [`bucket = ?`, `status = 'ready'`];
  const params: (string | number)[] = [bucket];
  if (sp.q) { where.push(`(filename LIKE ? ESCAPE '\\' OR COALESCE(title, '') LIKE ? ESCAPE '\\' OR COALESCE(alt_en, '') LIKE ? ESCAPE '\\')`); params.push(likeParam(sp.q), likeParam(sp.q), likeParam(sp.q)); }
  if (sp.kind && sp.kind in KIND_LABEL) { where.push(`kind = ?`); params.push(sp.kind); }
  const sql = `FROM media WHERE ${where.join(" AND ")}`;
  const [items, total, selected] = await Promise.all([
    all<MediaRow>(`SELECT * ${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`, ...params, PAGE, (page - 1) * PAGE),
    first<{ n: number; bytes: number }>(`SELECT COUNT(*) AS n, COALESCE(SUM(size), 0) AS bytes ${sql}`, ...params),
    sp.item ? first<MediaRow & { uploader: string | null }>(`SELECT m.*, COALESCE(NULLIF(u.name, ''), u.email) AS uploader FROM media m LEFT JOIN users u ON u.id = m.created_by WHERE m.id = ? AND m.bucket = ?`, sp.item, bucket) : null,
  ]);
  const usage = selected ? await mediaUsage(selected.id) : [];
  const keep = { tab: sp.tab, q: sp.q, kind: sp.kind };
  const href = (extra: Record<string, string | undefined>) => `/admin/media?${new URLSearchParams(Object.entries({ ...keep, page: page > 1 ? String(page) : undefined, ...extra }).filter(([, v]) => v) as [string, string][])}`;
  const fileUrl = (m: MediaRow) => (m.bucket === "public" ? publicMediaUrl(m.storage_key) : `/api/admin/media/${m.id}`);
  return (
    <>
      <PageHeader
        title="Media library"
        description={
          bucket === "public"
            ? "Images and files shown on the public website. Anyone can open them once they are used on a page."
            : "Course videos and downloads. Stored privately: students can open a file only through a lesson they have access to."
        }
      />
      {courseFiles ? (
        <div role="tablist" aria-label="Library" className="mb-5 flex gap-1 border-b border-line">
          {[
            { key: undefined, label: "Website images and files" },
            { key: "course", label: "Course files (private)" },
          ].map((t) => (
            <Link key={t.label} role="tab" aria-selected={(sp.tab === "course") === (t.key === "course")} href={`/admin/media${t.key ? `?tab=${t.key}` : ""}`} className={cn("-mb-px border-b-2 px-3 py-2.5 text-[14px] font-medium", (sp.tab === "course") === (t.key === "course") ? "border-ink text-fg" : "border-transparent text-fg-muted hover:text-fg")}>
              {t.label}
            </Link>
          ))}
        </div>
      ) : null}
      <div className="mb-6">
        <LibraryUploader
          bucket={bucket}
          accept={acceptFor(bucket)}
          label={bucket === "public" ? "Drop images (JPG, PNG, WebP, AVIF, GIF) or PDFs here, or choose files. SVG is not accepted." : "Drop videos (MP4 recommended), PDFs, Excel, Power BI, CSV or ZIP files here, or choose files."}
        />
      </div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchBox placeholder="Search file name or description" />
        <FilterSelect param="kind" label="All types" options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))} />
        <span className="text-[13px] text-fg-muted sm:ml-auto">
          {total?.n ?? 0} files · {fmtBytes(total?.bytes ?? 0)}
        </span>
      </div>
      <div className={cn("grid gap-6", selected && "xl:grid-cols-[minmax(0,1fr)_24rem]")}>
        <Card padded={false}>
          {items.length ? (
            <>
              <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
                {items.map((m) => (
                  <li key={m.id}>
                    <Link href={href({ item: m.id })} className={cn("group block overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-card", selected?.id === m.id ? "border-ink ring-1 ring-ink" : "border-line")} aria-label={`${m.filename}, details`}>
                      <span className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-paper-2">
                        {m.kind === "image" && m.bucket === "public" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={publicMediaUrl(m.storage_key)} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <Icon kind={m.kind} />
                        )}
                      </span>
                      <span className="block px-2.5 py-2">
                        <span className="block truncate text-[12.5px] font-medium">{m.filename}</span>
                        <span className="block text-[11.5px] text-fg-subtle">
                          {fmtBytes(m.size)}
                          {m.kind === "image" && !m.alt_en && m.bucket === "public" ? <span className="ml-1 text-warning">· no description</span> : null}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Pagination page={page} pageSize={PAGE} total={total?.n ?? 0} params={keep} base="/admin/media" />
            </>
          ) : (
            <EmptyState icon={<ImageIcon className="h-5 w-5" />} title={sp.q || sp.kind ? "No files match" : "No files yet"} body={sp.q || sp.kind ? "Try another search." : "Upload files with the box above."} />
          )}
        </Card>
        {selected ? (
          <aside className="xl:sticky xl:top-6 xl:self-start">
            <Card
              title={<span className="block truncate">{selected.filename}</span>}
              actions={
                <Link href={href({ item: undefined })} className="rounded p-1 text-fg-subtle hover:text-fg" aria-label="Close details">
                  <X className="h-4 w-4" />
                </Link>
              }
            >
              {selected.kind === "image" && selected.bucket === "public" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl(selected)} alt={selected.alt_en ?? ""} className="mb-4 max-h-64 w-full rounded-md border border-line bg-paper-2 object-contain" />
              ) : null}
              <dl className="mb-4 grid grid-cols-[6.5rem_1fr] gap-y-1.5 text-[13px]">
                <dt className="text-fg-muted">Size</dt>
                <dd>{fmtBytes(selected.size)}</dd>
                {selected.width ? (
                  <>
                    <dt className="text-fg-muted">Dimensions</dt>
                    <dd className="tabular">
                      {selected.width} x {selected.height}
                    </dd>
                  </>
                ) : null}
                <dt className="text-fg-muted">Uploaded</dt>
                <dd>
                  {fmtDate(selected.created_at)}
                  {selected.uploader ? ` by ${selected.uploader}` : ""}
                </dd>
                <dt className="text-fg-muted">Used in</dt>
                <dd>{usage.length ? usage.join("; ") : "Not used anywhere"}</dd>
              </dl>
              <div className="mb-4 flex flex-wrap gap-2">
                <LinkButton href={fileUrl(selected)} external size="sm">
                  Open
                </LinkButton>
                {selected.bucket === "public" ? (
                  <span className="self-center break-all font-mono text-[11.5px] text-fg-subtle">{publicMediaUrl(selected.storage_key)}</span>
                ) : null}
              </div>
              <ActionForm action={updateMedia.bind(null, selected.id)} className="space-y-3 border-t border-line pt-4">
                {selected.kind === "image" ? (
                  <>
                    <FieldRow label="Description for screen readers (English)" htmlFor="alt_en" help="What the image shows, in one sentence. Leave empty for decorative images.">
                      <TextInput name="alt_en" defaultValue={selected.alt_en ?? ""} maxLength={300} />
                    </FieldRow>
                    <FieldRow label="Description (Azerbaijani)" htmlFor="alt_az">
                      <TextInput name="alt_az" defaultValue={selected.alt_az ?? ""} maxLength={300} lang="az" />
                    </FieldRow>
                  </>
                ) : null}
                <FieldRow label="Internal title" htmlFor="title" help="Helps you find the file. Not shown on the website.">
                  <TextInput name="title" defaultValue={selected.title ?? ""} maxLength={200} />
                </FieldRow>
                <SubmitButton size="sm">Save</SubmitButton>
              </ActionForm>
              <div className="mt-5 border-t border-line pt-4">
                {usage.length ? (
                  <p className="text-[12.5px] text-fg-subtle">This file is in use, so it cannot be deleted. Remove it where it is used first.</p>
                ) : (
                  <ActionButton action={removeMedia.bind(null, selected.id)} variant="danger" confirm={{ title: `Delete ${selected.filename}?`, body: "The file is removed from storage permanently.", confirmLabel: "Delete file", danger: true }}>
                    Delete file
                  </ActionButton>
                )}
              </div>
            </Card>
          </aside>
        ) : null}
      </div>
    </>
  );
}
