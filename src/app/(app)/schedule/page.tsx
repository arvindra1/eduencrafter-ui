"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, ClipboardCheck, Radio } from "lucide-react";
import { assessmentApi, commApi, type Assessment, type VideoSession } from "@/lib/services-api";
import { Badge, Card, Empty, fmtDateTime, Loading, Notice, PageHeader } from "@/components/app/kit";

type ScheduleItem = { id: string; kind: "live_class" | "assessment"; title: string; date?: string; status: string; href: string };

export default function SchedulePage() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      commApi.listSessions().catch(() => ({ items: [] as VideoSession[] })),
      assessmentApi.list({ limit: 100 }).catch(() => ({ items: [] as Assessment[] })),
    ])
      .then(([sess, assess]) => {
        const list: ScheduleItem[] = [
          ...(sess.items ?? []).map((s) => ({
            id: `v_${s.id}`,
            kind: "live_class" as const,
            title: s.title,
            date: s.startedAt || s.scheduledAt,
            status: s.status,
            href: "/live-classes",
          })),
          ...(assess.items ?? [])
            .filter((a) => a.dueDate)
            .map((a) => ({
              id: `a_${a.id}`,
              kind: "assessment" as const,
              title: `${a.title} (Due)`,
              date: a.dueDate,
              status: a.status,
              href: a.type === "lab" ? "/labs" : "/assessments",
            })),
        ].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        setItems(list);
      })
      .catch((e) => setErr((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon={CalendarDays} title="Schedule" sub="Upcoming live classes and assessment deadlines" />
      {err && <Notice kind="error">{err}</Notice>}
      {loading ? (
        <Loading />
      ) : !items.length ? (
        <Empty icon={CalendarDays} title="Nothing scheduled yet" sub="Scheduled live classes and dated assessments will appear here." />
      ) : (
        <div className="space-y-3">
          {items.map((it) => (
            <Link key={it.id} href={it.href}>
              <Card className="flex items-center justify-between gap-4 p-4 transition hover:border-brand/40">
                <div className="flex items-center gap-3">
                  <span className={`grid size-10 place-items-center rounded-2xl ${it.kind === "live_class" ? "bg-red-500/10 text-red-500" : "bg-brand/10 text-brand"}`}>
                    {it.kind === "live_class" ? <Radio className="size-5" /> : <ClipboardCheck className="size-5" />}
                  </span>
                  <div>
                    <div className="font-semibold">{it.title}</div>
                    <div className="text-xs text-muted">{fmtDateTime(it.date)}</div>
                  </div>
                </div>
                <Badge tone={it.status === "live" ? "red" : "muted"}>{it.status}</Badge>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
