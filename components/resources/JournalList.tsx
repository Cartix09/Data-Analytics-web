"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ResourceCategory, ResourcePost } from "@/content/types";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";

interface Props {
  categories: ResourceCategory[];
  posts: ResourcePost[];
  t: { topics: string; allTopics: string; empty: string; comingSoon: string };
}

export function JournalList({ categories, posts, t }: Props) {
  const [topic, setTopic] = useState<string>("all");
  const used = categories.filter((c) => posts.some((p) => p.category === c.slug));
  const visible = topic === "all" ? posts : posts.filter((p) => p.category === topic);
  const label = (slug: string) => categories.find((c) => c.slug === slug)?.label ?? slug;

  return (
    <div>
      <div role="group" aria-label={t.topics} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ slug: "all", label: t.allTopics }, ...used].map((c) => {
          const on = topic === c.slug;
          return (
            <button
              key={c.slug}
              type="button"
              aria-pressed={on}
              onClick={() => setTopic(c.slug)}
              className={cn(
                "press h-9 shrink-0 rounded-full border px-4 text-[13.5px] font-medium transition-colors",
                on ? "border-ink bg-ink text-fg-inverse" : "border-line-strong bg-white hover:border-fg/40"
              )}
            >
              {c.label}
            </button>
          );
        })}
      </div>
      {visible.length ? (
        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => {
            const live = p.status === "published" && p.href;
            const Inner = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-accent-ink">{label(p.category)}</span>
                  {live ? <ArrowUpRight className="nudge-x h-4 w-4 text-fg-muted" aria-hidden /> : <Chip tone="muted">{t.comingSoon}</Chip>}
                </div>
                <h3 className="mt-5 text-title">{p.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{p.description}</p>
              </>
            );
            return (
              <li key={p.title} className="subgrid-card [--rows:3]">
                {live ? (
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="lift group row-span-3 grid grid-rows-subgrid rounded-lg border border-line bg-white p-6">
                    {Inner}
                  </a>
                ) : (
                  <article className="row-span-3 grid grid-rows-subgrid rounded-lg border border-line bg-white p-6">{Inner}</article>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-8 text-fg-muted">{t.empty}</p>
      )}
    </div>
  );
}
