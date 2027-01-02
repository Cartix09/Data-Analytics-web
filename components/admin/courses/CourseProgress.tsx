import Link from "@/components/ui/DynamicLink";
import type { CourseAnalytics, StudentProgress } from "@/lib/server/learning-stats";
import { STALLED_DAYS } from "@/lib/server/learning-stats";
import { ActivityChart } from "@/components/learn/ActivityChart";
import { Badge, Card, EmptyState, Pagination, relTime, Stat, Table, Td, Th } from "../ui";
import { cn } from "@/lib/cn";

/**
 * Students and progress for one course, from the website's own records
 * (lesson progress, quiz attempts and study time). No third-party tracking.
 * Staff who preview the course are not counted.
 */

const hours = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
const weekLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** A thin progress meter with its value as text beside it. */
function Meter({ value, label }: { value: number; label?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-paper-2">
        <span className="block h-full rounded-full bg-accent-ink" style={{ width: `${Math.min(100, Math.max(value > 0 ? 3 : 0, value))}%` }} />
      </span>
      <span className="tabular text-[13px]">{label ?? `${value}%`}</span>
    </span>
  );
}

function StudentState({ s }: { s: StudentProgress }) {
  if (s.enrollmentStatus === "revoked") return <Badge tone="danger">Access removed</Badge>;
  if (s.enrollmentStatus === "suspended") return <Badge tone="warning">Paused</Badge>;
  if (s.expired) return <Badge tone="warning">Access ended</Badge>;
  if (s.lessons > 0 && s.completed >= s.lessons) return <Badge tone="success">Finished</Badge>;
  if (s.stalled) return <Badge tone="warning">Stalled</Badge>;
  if (!s.lastActive) return <Badge>Not started</Badge>;
  return <Badge tone="info">Learning</Badge>;
}

/** Students per page in the table; the totals above it cover every student. */
const PAGE_SIZE = 50;
/** Stalled students listed at once; the count covers all of them. */
const STALLED_SHOWN = 30;

export function CourseProgress({ data, courseId, page: rawPage = 1 }: { data: CourseAnalytics; courseId: string; page?: number }) {
  const { totals, students, modules, lessons, quizzes, weeks } = data;
  const pages = Math.max(1, Math.ceil(students.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(rawPage) || 1), pages);
  const shown = students.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  if (!students.length)
    return (
      <EmptyState
        title="No students in this course yet."
        body="Enroll students from their page in Students. Their progress, quiz results and study time appear here once they start."
        action={
          <Link href="/admin/students" className="font-medium text-accent-ink underline-offset-4 hover:underline">
            Go to Students
          </Link>
        }
      />
    );
  const stalled = students.filter((s) => s.stalled);
  const moduleTitle = new Map(modules.map((m) => [m.id, m.title]));
  const lastWeek = weeks[weeks.length - 1];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Students enrolled" value={totals.enrolled} hint={`${totals.completedCourse} finished every lesson they have`} />
        <Stat label="Active in the last 7 days" value={totals.active7} hint={`${hours(totals.minutes)} of video watched in the last 12 weeks`} />
        <Stat label="Average progress" value={`${totals.averagePercent}%`} hint="Of the lessons each student can open" />
        <Stat label="Stalled" value={totals.stalled} hint={`No activity for ${STALLED_DAYS} days, or never started after a week`} />
      </div>

      {stalled.length ? (
        <Card title="Students who may need a nudge" description={`They have lessons left and no activity for ${STALLED_DAYS} days (or never started a week after enrolling). Contact them from their student page.`}>
          <ul className="divide-y divide-line">
            {stalled.slice(0, STALLED_SHOWN).map((s) => (
              <li key={s.userId} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0">
                <Link href={`/admin/students/${s.userId}`} prefetch={false} className="min-w-0 flex-1 truncate text-[14px] font-medium underline-offset-4 hover:underline">
                  {s.name || s.email}
                </Link>
                <Meter value={s.percent} />
                <span className="text-[13px] text-fg-muted">{s.lastActive ? `Last active ${relTime(s.lastActive)}` : `Never started, enrolled ${relTime(s.enrolledAt)}`}</span>
              </li>
            ))}
          </ul>
          {stalled.length > STALLED_SHOWN ? <p className="mt-3 text-[13px] text-fg-muted">And {stalled.length - STALLED_SHOWN} more. The Students table below shows everyone, with their state.</p> : null}
        </Card>
      ) : null}

      <Card title="Students active each week, last 12 weeks" description="A student counts once a week if they watched, completed a lesson or took a quiz.">
        <ActivityChart
          floor={Math.max(2, totals.enrolled)}
          label={`Students active each week for the last 12 weeks. This week: ${lastWeek?.active ?? 0}.`}
          caption={`This week: ${lastWeek?.active ?? 0} active ${(lastWeek?.active ?? 0) === 1 ? "student" : "students"}. Hover a week for its numbers.`}
          days={weeks.map((w) => ({
            label: weekLabel(w.week),
            minutes: w.active,
            text: `Week of ${weekLabel(w.week)}: ${w.active} active ${w.active === 1 ? "student" : "students"}, ${hours(w.minutes)} watched`,
          }))}
        />
      </Card>

      <Card title="Students" description="Progress counts the published lessons each student can open today." padded={false}>
        <Table>
          <thead>
            <tr>
              <Th>Student</Th>
              <Th>Access</Th>
              <Th>Progress</Th>
              <Th>Last active</Th>
              <Th>Watched, 12 weeks</Th>
              <Th>Quiz average</Th>
              <Th>State</Th>
            </tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.userId} className={cn(s.enrollmentStatus !== "active" && "text-fg-muted")}>
                <Td>
                  <Link href={`/admin/students/${s.userId}`} prefetch={false} className="font-medium underline-offset-4 hover:underline">
                    {s.name || s.email}
                  </Link>
                  {s.name ? <span className="block text-[12.5px] text-fg-subtle">{s.email}</span> : null}
                </Td>
                <Td className="whitespace-nowrap text-[13px]">{s.fullAccess ? "Full course" : `${s.modules} of ${modules.length} modules`}</Td>
                <Td className="whitespace-nowrap">
                  <Meter value={s.percent} label={`${s.percent}%, ${s.completed} of ${s.lessons}`} />
                </Td>
                <Td className="whitespace-nowrap text-[13px]">{s.lastActive ? relTime(s.lastActive) : "Never"}</Td>
                <Td className="tabular whitespace-nowrap text-[13px]">{s.minutes ? hours(s.minutes) : "None"}</Td>
                <Td className="tabular text-[13px]">{s.quizAverage === null ? "No quiz yet" : `${s.quizAverage}%`}</Td>
                <Td>
                  <StudentState s={s} />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
        {pages > 1 ? <Pagination page={page} pageSize={PAGE_SIZE} total={students.length} params={{ tab: "students" }} base={`/admin/courses/${courseId}`} /> : null}
      </Card>

      <Card title="Module completion" description="Students with each module open, and how far they are on average." padded={false}>
        <Table>
          <thead>
            <tr>
              <Th>Module</Th>
              <Th>Students with access</Th>
              <Th>Finished the module</Th>
              <Th>Average progress</Th>
            </tr>
          </thead>
          <tbody>
            {modules.map((m) => (
              <tr key={m.id}>
                <Td>
                  <span className="font-medium">{m.title}</span>
                  <span className="mt-0.5 flex flex-wrap gap-1.5">
                    {m.status !== "published" ? <Badge>Draft</Badge> : null}
                    {m.free ? <Badge tone="success">Free</Badge> : null}
                    {m.releaseOn && m.releaseOn > new Date().toISOString().slice(0, 10) ? <Badge tone="info">Opens {weekLabel(m.releaseOn)}</Badge> : null}
                  </span>
                </Td>
                <Td className="tabular text-[13px]">{m.students}</Td>
                <Td className="tabular text-[13px]">
                  {m.finished} of {m.students}
                </Td>
                <Td>
                  <Meter value={m.averagePercent} />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Card title="Lesson engagement" description="For each published lesson: students who can open it, started it and completed it. For videos, how far students got on average." padded={false}>
        <Table>
          <thead>
            <tr>
              <Th>Lesson</Th>
              <Th>Started</Th>
              <Th>Completed</Th>
              <Th>Average watched</Th>
            </tr>
          </thead>
          <tbody>
            {lessons
              .filter((l) => l.status === "published")
              .map((l) => (
                <tr key={l.id}>
                  <Td>
                    <Link href={`/admin/courses/${courseId}/lessons/${l.id}`} prefetch={false} className="font-medium underline-offset-4 hover:underline">
                      {l.title}
                    </Link>
                    <span className="block text-[12.5px] text-fg-subtle">
                      {moduleTitle.get(l.moduleId)}, {l.kind === "text" ? "written" : l.kind}
                    </span>
                  </Td>
                  <Td className="tabular whitespace-nowrap text-[13px]">
                    {l.started} of {l.eligible}
                  </Td>
                  <Td className="tabular whitespace-nowrap text-[13px]">
                    {l.completed} of {l.eligible}
                  </Td>
                  <Td>{l.kind !== "video" ? <span className="text-[13px] text-fg-subtle">Not a video</span> : l.averageWatched === null ? <span className="text-[13px] text-fg-subtle">Not watched yet</span> : <Meter value={l.averageWatched} />}</Td>
                </tr>
              ))}
          </tbody>
        </Table>
      </Card>

      {quizzes.length ? (
        <Card title="Quiz performance" description="Best score per student. The hardest question is the one answered wrongly most often." padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>Quiz</Th>
                <Th>Students</Th>
                <Th>Passed</Th>
                <Th>Average best score</Th>
                <Th>Hardest question</Th>
              </tr>
            </thead>
            <tbody>
              {quizzes.map((q) => (
                <tr key={q.lessonId}>
                  <Td className="font-medium">{q.title}</Td>
                  <Td className="tabular text-[13px]">
                    {q.students} ({q.attempts} {q.attempts === 1 ? "attempt" : "attempts"})
                  </Td>
                  <Td className="tabular text-[13px]">
                    {q.passed} of {q.students}
                  </Td>
                  <Td>{q.students ? <Meter value={q.averageBest} /> : <span className="text-[13px] text-fg-subtle">No attempts</span>}</Td>
                  <Td className="max-w-xs text-[13px]">{q.hardest ? `${q.hardest.prompt} (${q.hardest.correct}% correct)` : <span className="text-fg-subtle">None yet</span>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      ) : null}
    </div>
  );
}
