"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2, Printer } from "lucide-react";
import { courseFetchApi, type Course, type Enrollment } from "@/lib/services-api";
import { useSession } from "@/components/app/session";
import { Badge, Button, Card, Empty, fmtDate, Loading, Modal, Notice, PageHeader } from "@/components/app/kit";

export default function CertificatesPage() {
  const { session } = useSession();
  const [items, setItems] = useState<{ enrollment: Enrollment; course: Course }[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [selected, setSelected] = useState<{ enrollment: Enrollment; course: Course } | null>(null);

  useEffect(() => {
    courseFetchApi
      .myCourses()
      .then((r) => setItems((r.items ?? []).filter((x) => x.enrollment.status === "completed" || x.enrollment.progressPct >= 100)))
      .catch((e) => setErr((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader icon={Award} title="Certificates" sub="Completion certificates earned from finished courses" />
      {err && <Notice kind="error">{err}</Notice>}
      {loading ? (
        <Loading />
      ) : !items.length ? (
        <Empty icon={Award} title="No certificates earned yet" sub="Complete 100% of a course's lessons to unlock your completion certificate." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <Card key={it.enrollment.id} className="p-5">
              <div className="flex items-center justify-between">
                <Badge tone="green"><CheckCircle2 className="size-3" />Completed</Badge>
                <span className="text-xs text-muted">{fmtDate(it.enrollment.completedAt || it.enrollment.enrolledAt)}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-bold">{it.course.title}</h3>
              <p className="mt-1 text-xs text-muted">Awarded to {session.user.name}</p>
              <Button className="mt-4 w-full" icon={Award} onClick={() => setSelected(it)}>View Certificate</Button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Certificate of Completion" footer={<Button icon={Printer} onClick={() => window.print()}>Print</Button>} wide>
        {selected && (
          <div className="rounded-3xl border-2 border-brand/40 bg-brand/5 p-10 text-center">
            <Award className="mx-auto size-12 text-brand" />
            <div className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-muted">EduEncrafters Certificate</div>
            <h2 className="mt-4 font-display text-3xl font-extrabold">{session.user.name}</h2>
            <p className="mt-2 text-sm text-muted">has successfully completed</p>
            <div className="mt-2 font-display text-2xl font-bold text-brand">{selected.course.title}</div>
            <p className="mt-6 text-xs text-muted">Issued {fmtDate(selected.enrollment.completedAt || selected.enrollment.enrolledAt)} · Ref: <code>{selected.enrollment.id}</code></p>
          </div>
        )}
      </Modal>
    </div>
  );
}
