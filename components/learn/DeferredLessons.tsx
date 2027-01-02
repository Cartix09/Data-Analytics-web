"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CurriculumRow, type CompactLesson, type RowLabels } from "./CurriculumRow";

/**
 * The lessons of a collapsed module, built when the student opens it. A
 * long course then sends and renders only the module in view, not hundreds
 * of rows twice (the sidebar and, on phones, the content tab).
 */
export function DeferredLessons({
  lessons,
  courseSlug,
  moduleSlug,
  moduleUnlocked,
  side,
  labels,
  currentLessonId,
}: {
  lessons: CompactLesson[];
  courseSlug: string;
  moduleSlug: string;
  moduleUnlocked: boolean;
  side: boolean;
  labels: RowLabels;
  currentLessonId?: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const details = ref.current?.closest("details");
    if (!details || details.open) return setShown(true);
    const onToggle = () => {
      if (details.open) setShown(true);
    };
    details.addEventListener("toggle", onToggle);
    return () => details.removeEventListener("toggle", onToggle);
  }, []);
  return (
    <ul ref={ref} className={cn(side ? "pb-2" : "border-t border-line")}>
      {shown
        ? lessons.map((l) => (
            <CurriculumRow key={l.id} l={l} href={`/learn/${courseSlug}/${moduleSlug}/${l.slug}`} side={side} current={l.id === currentLessonId} moduleUnlocked={moduleUnlocked} labels={labels} />
          ))
        : null}
    </ul>
  );
}
