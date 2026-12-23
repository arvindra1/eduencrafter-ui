"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileCheck2,
  Play,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  assessmentApi,
  examConductApi,
  examManageApi,
  type Assessment,
  type Exam,
  type ExamAnalytics,
  type ExamAttempt,
  type Question,
  type Submission,
} from "@/lib/services-api";
import { roleCaps } from "@/lib/roles";
import { useSession } from "../session";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  fmtDate,
  fmtDateTime,
  inputCls,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Stats,
  Tabs,
  Toggle,
  Toolbar,
  type TabDef,
} from "../kit";
import { ExamRunnerModal } from "./exam-runner";

export function AssessmentsPage({ initialType }: { initialType?: string }) {
  const { session } = useSession();
  const caps = roleCaps(session);
  const tabs: TabDef[] = [
    { key: "assessments", label: initialType === "lab" ? "Labs" : "Assessments", icon: ClipboardCheck },
    { key: "exams", label: "Exams & Attempts", icon: FileCheck2 },
    ...(caps.canManageExams ? [{ key: "bank", label: "Question Bank", icon: Database }] : []),
  ];
  const [tab, setTab] = useState("assessments");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [runner, setRunner] = useState<{ examId?: string; resumeAttemptId?: string } | null>(null);
  const notify = useCallback((kind: "success" | "error", text: string) => setNotice({ kind, text }), []);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        icon={ClipboardCheck}
        title={initialType === "lab" ? "Labs" : "Assessments & Exams"}
        sub={caps.canManageAssessments ? "Author assessments, rubrics, exams, question bank, grade submissions, and monitor proctoring" : "Submit assignments, complete labs, and take timed exams"}
      />
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}
      <Tabs id={`assess-${initialType ?? "all"}`} tabs={tabs} value={tab} onChange={setTab} />

      {tab === "assessments" && <AssessmentsTab filterType={initialType} canManage={caps.canManageAssessments} onNotify={notify} />}
      {tab === "exams" && (
        <ExamsTab
          canManage={caps.canManageExams}
          canProctor={caps.canProctorExams}
          onStartExam={(examId) => setRunner({ examId })}
          onResumeAttempt={(resumeAttemptId) => setRunner({ resumeAttemptId })}
          onNotify={notify}
        />
      )}
      {tab === "bank" && caps.canManageExams && <QuestionBankTab onNotify={notify} />}

      {runner && (
        <ExamRunnerModal
          examId={runner.examId}
          resumeAttemptId={runner.resumeAttemptId}
          onClose={() => setRunner(null)}
          onFinished={(a) => {
            setRunner(null);
            setNotice({
              kind: "success",
              text: a.status === "pending_manual_review" ? "Exam submitted! Subjective questions await instructor review." : `Exam submitted! Score: ${a.score}/${a.totalMarks} (${a.passed ? "Passed" : "Not passed"}).`,
            });
          }}
        />
      )}
    </div>
  );
}

/* ==================== Assessments Tab ==================== */

function AssessmentsTab({ filterType, canManage, onNotify }: { filterType?: string; canManage: boolean; onNotify: (k: "success" | "error", t: string) => void }) {
  const [items, setItems] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Assessment> | null>(null);
  const [submitting, setSubmitting] = useState<Assessment | null>(null);
  const [subsView, setSubsView] = useState<Assessment | null>(null);
  const [mySubsView, setMySubsView] = useState<Assessment | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await assessmentApi.list({ type: filterType, limit: 100 });
      setItems(r.items ?? []);
    } catch (e) {
      onNotify("error", (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filterType, onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      {canManage && (
        <Toolbar>
          <div className="flex-1" />
          <Button
            icon={Plus}
            onClick={() =>
              setEditing({
                title: "",
                description: "",
                type: (filterType as Assessment["type"]) || "assignment",
                maxScore: 100,
                passingScore: 60,
                latePolicy: "penalty",
                latePenaltyPercent: 10,
                allowResubmit: true,
                rubric: [{ title: "Correctness", maxPoints: 50 }, { title: "Quality & Presentation", maxPoints: 50 }],
              })
            }
          >
            New {filterType === "lab" ? "Lab" : "Assessment"}
          </Button>
        </Toolbar>
      )}

      {loading ? (
        <Loading />
      ) : !items.length ? (
        <Empty icon={ClipboardCheck} title="No assessments yet" sub={canManage ? "Create an assessment to publish to learners." : "Check back once your instructor publishes an assessment."} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((a) => (
            <Card key={a.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold">{a.title}</span>
                    <Badge tone={a.status === "published" ? "green" : "muted"}>{a.status}</Badge>
                    <Badge tone="accent">{a.type}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">{a.description || "—"}</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-muted">
                Max: <b>{a.maxScore}</b> · Pass: <b>{a.passingScore}</b> · Late: <b>{a.latePolicy}</b>{a.latePolicy === "penalty" ? ` (-${a.latePenaltyPercent}%)` : ""} · Due: <b>{fmtDate(a.dueDate)}</b>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {a.status === "published" && <Button size="sm" icon={Send} onClick={() => setSubmitting(a)}>Submit</Button>}
                <Button size="sm" variant="secondary" onClick={() => setMySubsView(a)}>My Submissions</Button>
                {canManage && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => setSubsView(a)}>Grade Submissions</Button>
                    {a.status !== "published" && (
                      <Button size="sm" onClick={async () => { await assessmentApi.publish(a.id); onNotify("success", "Published."); load(); }}>Publish</Button>
                    )}
                    <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await assessmentApi.delete(a.id); onNotify("success", "Deleted."); load(); }} />
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Assessment */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Create Assessment"
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!editing) return;
                try {
                  await assessmentApi.create(editing);
                  setEditing(null);
                  onNotify("success", "Assessment created.");
                  load();
                } catch (e) {
                  onNotify("error", (e as Error).message);
                }
              }}
            >
              Save
            </Button>
          </>
        }
      >
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><input className={inputCls} value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></Field>
            <Field label="Type">
              <select className={inputCls} value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as Assessment["type"] })}>
                {["assignment", "quiz", "project", "case_study", "lab", "peer_review"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Course ID (optional)"><input className={inputCls} value={editing.courseId ?? ""} onChange={(e) => setEditing({ ...editing, courseId: e.target.value })} /></Field>
            <Field label="Due Date (optional)"><input className={inputCls} type="date" onChange={(e) => setEditing({ ...editing, dueDate: e.target.value ? new Date(e.target.value).toISOString() : undefined })} /></Field>
            <Field label="Max Score"><input className={inputCls} type="number" value={editing.maxScore ?? 100} onChange={(e) => setEditing({ ...editing, maxScore: Number(e.target.value) })} /></Field>
            <Field label="Passing Score"><input className={inputCls} type="number" value={editing.passingScore ?? 60} onChange={(e) => setEditing({ ...editing, passingScore: Number(e.target.value) })} /></Field>
            <Field label="Late Policy">
              <select className={inputCls} value={editing.latePolicy} onChange={(e) => setEditing({ ...editing, latePolicy: e.target.value as Assessment["latePolicy"] })}>
                <option value="accept">Accept</option>
                <option value="penalty">Penalty (%)</option>
                <option value="reject">Reject</option>
              </select>
            </Field>
            <Field label="Late Penalty (%)"><input className={inputCls} type="number" value={editing.latePenaltyPercent ?? 0} onChange={(e) => setEditing({ ...editing, latePenaltyPercent: Number(e.target.value) })} /></Field>
            <div className="sm:col-span-2"><Field label="Description"><textarea className={inputCls} rows={3} value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Toggle checked={!!editing.allowResubmit} onChange={(v) => setEditing({ ...editing, allowResubmit: v })} label="Allow resubmissions" /></div>
          </div>
        )}
      </Modal>

      {submitting && <SubmitAssessmentModal assessment={submitting} onClose={() => setSubmitting(null)} onNotify={onNotify} />}
      {mySubsView && <MySubmissionsModal assessment={mySubsView} onClose={() => setMySubsView(null)} />}
      {subsView && <GradeSubmissionsModal assessment={subsView} onClose={() => setSubsView(null)} onNotify={onNotify} />}
    </>
  );
}

function SubmitAssessmentModal({ assessment, onClose, onNotify }: { assessment: Assessment; onClose: () => void; onNotify: (k: "success" | "error", t: string) => void }) {
  const [textContent, setTextContent] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(draft: boolean) {
    setBusy(true);
    try {
      await assessmentApi.submit(assessment.id, {
        textContent,
        repoUrl: repoUrl || undefined,
        fileUrls: fileUrl ? [fileUrl] : undefined,
        codeSnippet: codeSnippet || undefined,
        draft,
      });
      onNotify("success", draft ? "Draft saved." : "Submission sent!");
      onClose();
    } catch (e) {
      onNotify("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Submit: ${assessment.title}`} wide footer={<><Button variant="secondary" loading={busy} onClick={() => submit(true)}>Save Draft</Button><Button icon={Send} loading={busy} onClick={() => submit(false)}>Submit</Button></>}>
      <div className="space-y-4">
        <Field label="Written response / notes"><textarea className={inputCls} rows={3} value={textContent} onChange={(e) => setTextContent(e.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Repository URL (optional)"><input className={inputCls} value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/..." /></Field>
          <Field label="Attachment / File URL (optional)"><input className={inputCls} value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://..." /></Field>
        </div>
        <Field label="Code snippet (optional)"><textarea className={`${inputCls} font-mono text-xs`} rows={4} value={codeSnippet} onChange={(e) => setCodeSnippet(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function MySubmissionsModal({ assessment, onClose }: { assessment: Assessment; onClose: () => void }) {
  const [items, setItems] = useState<Submission[]>([]);
  useEffect(() => {
    assessmentApi.mySubmissions(assessment.id).then((r) => setItems(r.items ?? [])).catch(() => {});
  }, [assessment.id]);
  return (
    <Modal open onClose={onClose} title={`My Submissions: ${assessment.title}`}>
      {!items.length ? <p className="text-sm text-muted">No submissions yet.</p> : (
        <div className="space-y-3">
          {items.map((s) => (
            <Card key={s.id} className="p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold">Attempt #{s.attemptNo} {s.isLate && <Badge tone="red">Late</Badge>}</span>
                <Badge tone={s.status === "graded" ? (s.passed ? "green" : "red") : "muted"}>{s.status}</Badge>
              </div>
              {s.status === "graded" && (
                <div className="mt-2 font-semibold">Score: {s.finalScore}/{assessment.maxScore} {s.penaltyAmount > 0 && <span className="text-xs text-muted">(raw {s.rawScore} − penalty {s.penaltyAmount})</span>}</div>
              )}
              {s.feedback && <p className="mt-2 rounded-xl bg-surface-2 p-2.5 text-xs">{s.feedback}</p>}
            </Card>
          ))}
        </div>
      )}
    </Modal>
  );
}

function GradeSubmissionsModal({ assessment, onClose, onNotify }: { assessment: Assessment; onClose: () => void; onNotify: (k: "success" | "error", t: string) => void }) {
  const [items, setItems] = useState<Submission[]>([]);
  const [grading, setGrading] = useState<Submission | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [rawScore, setRawScore] = useState(0);
  const [feedback, setFeedback] = useState("");

  const load = useCallback(() => {
    assessmentApi.listSubmissions(assessment.id).then((r) => setItems(r.items ?? [])).catch((e) => onNotify("error", (e as Error).message));
  }, [assessment.id, onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Modal open onClose={onClose} title={`Submissions: ${assessment.title}`} wide>
      {!grading ? (
        <div className="space-y-3">
          {items.map((s) => (
            <Card key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div>
                <div className="font-semibold">{s.userName || s.userId} · Attempt #{s.attemptNo} {s.isLate && <Badge tone="red">Late</Badge>}</div>
                <div className="text-xs text-muted">{fmtDateTime(s.submittedAt)} · Status: {s.status}{s.status === "graded" ? ` · ${s.finalScore}/${assessment.maxScore}` : ""}</div>
              </div>
              <Button size="sm" onClick={() => { setGrading(s); setFeedback(s.feedback || ""); setRawScore(s.rawScore || 0); setScores({}); }}>Grade</Button>
            </Card>
          ))}
          {!items.length && <p className="text-center text-sm text-muted py-6">No submissions received yet.</p>}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface-2/50 p-4 text-sm space-y-1">
            <div><b>{grading.userName || grading.userId}</b> {grading.isLate && <Badge tone="red">Late</Badge>}</div>
            {grading.textContent && <p>{grading.textContent}</p>}
            {grading.repoUrl && <a href={grading.repoUrl} target="_blank" rel="noreferrer" className="text-brand hover:underline block text-xs">{grading.repoUrl}</a>}
            {grading.codeSnippet && <pre className="mt-2 overflow-x-auto rounded-xl bg-bg p-2 text-xs">{grading.codeSnippet}</pre>}
          </div>
          {assessment.rubric?.length ? (
            <div className="space-y-2">
              {assessment.rubric.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 text-sm">
                  <div><div className="font-semibold">{c.title}</div><div className="text-xs text-muted">Max {c.maxPoints}</div></div>
                  <input className="w-24 rounded-xl border border-line bg-bg px-3 py-1.5 text-sm" type="number" max={c.maxPoints} min={0} value={scores[c.id!] ?? 0} onChange={(e) => setScores({ ...scores, [c.id!]: Number(e.target.value) })} />
                </div>
              ))}
            </div>
          ) : (
            <Field label={`Score (max ${assessment.maxScore})`}><input className={inputCls} type="number" value={rawScore} onChange={(e) => setRawScore(Number(e.target.value))} /></Field>
          )}
          <Field label="Feedback"><textarea className={inputCls} rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setGrading(null)}>Back</Button>
            <Button variant="secondary" onClick={async () => { await assessmentApi.returnSubmission(assessment.id, grading.id, feedback); setGrading(null); load(); onNotify("success", "Returned for revision."); }}>Return</Button>
            <Button
              icon={CheckCircle2}
              onClick={async () => {
                const rubricScores = assessment.rubric?.length
                  ? assessment.rubric.map((c) => ({ criterionId: c.id!, points: scores[c.id!] ?? 0 }))
                  : undefined;
                await assessmentApi.gradeSubmission(assessment.id, grading.id, { rubricScores, rawScore: rubricScores ? undefined : rawScore, feedback });
                setGrading(null);
                load();
                onNotify("success", "Submission graded.");
              }}
            >
              Save Grade
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ==================== Exams Tab ==================== */

function ExamsTab({
  canManage,
  canProctor,
  onStartExam,
  onResumeAttempt,
  onNotify,
}: {
  canManage: boolean;
  canProctor: boolean;
  onStartExam: (examId: string) => void;
  onResumeAttempt: (attemptId: string) => void;
  onNotify: (k: "success" | "error", t: string) => void;
}) {
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [examIdInput, setExamIdInput] = useState("");
  const [creating, setCreating] = useState(false);
  const [newExam, setNewExam] = useState({ title: "", durationMinutes: 45, passingMarks: 4, maxAttempts: 2, maxTabSwitches: 3 });
  const [analytics, setAnalytics] = useState<ExamAnalytics | null>(null);
  const [proctorExam, setProctorExam] = useState<Exam | null>(null);
  const [examAttempts, setExamAttempts] = useState<ExamAttempt[]>([]);
  const [attachModal, setAttachModal] = useState<Exam | null>(null);
  const [secTitle, setSecTitle] = useState("Section A");
  const [selectedQ, setSelectedQ] = useState("");

  const load = useCallback(async () => {
    try {
      const aRes = await examConductApi.myAttempts().catch(() => ({ items: [] as ExamAttempt[] }));
      setAttempts(aRes.items ?? []);
      if (canManage) {
        const [eRes, qRes] = await Promise.all([
          examManageApi.listExams({ limit: 100 }),
          examManageApi.listQuestions({ limit: 100 }),
        ]);
        setExams(eRes.items ?? []);
        setQuestions(qRes.items ?? []);
      }
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }, [canManage, onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="mb-2 font-display text-base font-bold">Start a Timed Exam</div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className={inputCls} value={examIdInput} onChange={(e) => setExamIdInput(e.target.value)} placeholder="Enter Exam ID (e.g. seed_exam_cloud_midterm)" />
          <Button icon={Play} onClick={() => examIdInput.trim() && onStartExam(examIdInput.trim())}>Start Exam</Button>
          {canManage && <Button variant="secondary" icon={Plus} onClick={() => setCreating(true)}>New Exam</Button>}
        </div>
      </Card>

      {canManage && exams.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold">Managed Exams</h3>
          {exams.map((e) => (
            <Card key={e.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{e.title}</span>
                  <Badge tone={e.status === "published" ? "green" : "muted"}>{e.status}</Badge>
                </div>
                <div className="text-xs text-muted">{e.durationMinutes}m · Total {e.totalMarks} · Pass {e.passingMarks} · ID: <code>{e.id}</code></div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {e.status === "published" && <Button size="sm" icon={Play} onClick={() => onStartExam(e.id)}>Take</Button>}
                <Button size="sm" variant="secondary" onClick={() => setAttachModal(e)}>Sections / Qs</Button>
                {e.status !== "published" && <Button size="sm" onClick={async () => { try { await examManageApi.publishExam(e.id); onNotify("success", "Exam published."); load(); } catch (err) { onNotify("error", (err as Error).message); } }}>Publish</Button>}
                {canProctor && (
                  <>
                    <Button size="sm" variant="secondary" icon={ShieldAlert} onClick={async () => { setProctorExam(e); const r = await examConductApi.examAttempts(e.id); setExamAttempts(r.items ?? []); }}>Attempts</Button>
                    <Button size="sm" variant="secondary" icon={BarChart3} onClick={async () => setAnalytics(await examConductApi.analytics(e.id))}>Analytics</Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <div>
        <h3 className="mb-3 font-display text-lg font-bold">My Exam Attempts</h3>
        {!attempts.length ? (
          <Empty icon={FileCheck2} title="No exam attempts yet" sub="Enter an exam ID above or start a published exam." />
        ) : (
          <div className="space-y-2">
            {attempts.map((a) => (
              <Card key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div>
                  <div className="font-semibold">{a.examTitle} · Attempt #{a.attemptNumber}</div>
                  <div className="text-xs text-muted">{fmtDateTime(a.startedAt)} · {a.status} {a.status === "graded" ? `· Score ${a.score}/${a.totalMarks} (${a.passed ? "Passed" : "Failed"})` : ""}</div>
                </div>
                {a.status === "in_progress" ? (
                  <Button size="sm" icon={Play} onClick={() => onResumeAttempt(a.id)}>Resume</Button>
                ) : (
                  <Badge tone={a.passed ? "green" : "muted"}>{a.status}</Badge>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create Exam Modal */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Create Exam"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                try {
                  await examManageApi.createExam({
                    title: newExam.title,
                    durationMinutes: newExam.durationMinutes,
                    passingMarks: newExam.passingMarks,
                    maxAttempts: newExam.maxAttempts,
                    proctoring: { maxTabSwitches: newExam.maxTabSwitches, autoSubmitOnLimit: false, requireFullscreen: true, webcamRequired: false, blockCopyPaste: true },
                  });
                  setCreating(false);
                  onNotify("success", "Exam created.");
                  load();
                } catch (e) {
                  onNotify("error", (e as Error).message);
                }
              }}
            >
              Create
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Title"><input className={inputCls} value={newExam.title} onChange={(e) => setNewExam({ ...newExam, title: e.target.value })} /></Field></div>
          <Field label="Duration (min)"><input className={inputCls} type="number" value={newExam.durationMinutes} onChange={(e) => setNewExam({ ...newExam, durationMinutes: Number(e.target.value) })} /></Field>
          <Field label="Passing Marks"><input className={inputCls} type="number" value={newExam.passingMarks} onChange={(e) => setNewExam({ ...newExam, passingMarks: Number(e.target.value) })} /></Field>
          <Field label="Max Attempts"><input className={inputCls} type="number" value={newExam.maxAttempts} onChange={(e) => setNewExam({ ...newExam, maxAttempts: Number(e.target.value) })} /></Field>
          <Field label="Max Tab Switches"><input className={inputCls} type="number" value={newExam.maxTabSwitches} onChange={(e) => setNewExam({ ...newExam, maxTabSwitches: Number(e.target.value) })} /></Field>
        </div>
      </Modal>

      {/* Attach Sections/Questions Modal */}
      <Modal open={!!attachModal} onClose={() => { setAttachModal(null); load(); }} title={`Sections: ${attachModal?.title ?? ""}`} wide>
        {attachModal && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <input className={inputCls} value={secTitle} onChange={(e) => setSecTitle(e.target.value)} placeholder="New section title" />
              <Button onClick={async () => { const sec = await examManageApi.addSection(attachModal.id, { title: secTitle }); setAttachModal({ ...attachModal, sections: [...(attachModal.sections ?? []), sec] }); }}>Add Section</Button>
            </div>
            {(attachModal.sections ?? []).map((s) => (
              <Card key={s.id} className="p-3 space-y-2">
                <div className="font-bold text-sm">{s.title} ({s.questions?.length ?? 0} questions)</div>
                <div className="flex gap-2">
                  <select className={inputCls} value={selectedQ} onChange={(e) => setSelectedQ(e.target.value)}>
                    <option value="">Select question from bank...</option>
                    {questions.map((q) => <option key={q.id} value={q.id}>{q.prompt.slice(0, 60)} ({q.marks}m)</option>)}
                  </select>
                  <Button size="sm" onClick={async () => { if (!selectedQ) return; const updated = await examManageApi.attachQuestion(attachModal.id, s.id, { questionId: selectedQ }); setAttachModal(updated); }}>Attach</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Modal>

      {/* Analytics Modal */}
      <Modal open={!!analytics} onClose={() => setAnalytics(null)} title="Exam Analytics">
        {analytics && (
          <Stats
            items={[
              { label: "Attempts", value: analytics.totalAttempts, icon: FileCheck2 },
              { label: "Pass Rate", value: `${Math.round(analytics.passRatePct)}%`, icon: CheckCircle2 },
              { label: "Avg Score", value: analytics.averageScore.toFixed(1), icon: BarChart3 },
              { label: "Flagged", value: analytics.flaggedCount, icon: ShieldAlert },
            ]}
          />
        )}
      </Modal>

      {/* Proctor Attempts Modal */}
      <Modal open={!!proctorExam} onClose={() => setProctorExam(null)} title={`Attempts: ${proctorExam?.title ?? ""}`} wide>
        <div className="space-y-2">
          {examAttempts.map((a) => (
            <Card key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <div>
                <div className="font-semibold">{a.userName || a.userId} · {a.status} {a.flagged && <Badge tone="red">Flagged</Badge>}</div>
                <div className="text-xs text-muted">Score: {a.score}/{a.totalMarks} · Tab switches: {a.tabSwitchCount}</div>
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="secondary" onClick={async () => { await examConductApi.proctorAction(a.id, { action: "extend", extendMinutes: 10, reason: "Proctor extension" }); onNotify("success", "+10m extended."); }}>+10m</Button>
                <Button size="sm" variant="secondary" onClick={async () => { await examConductApi.proctorAction(a.id, { action: "force_submit" }); const r = await examConductApi.examAttempts(proctorExam!.id); setExamAttempts(r.items ?? []); }}>Force Submit</Button>
                <Button size="sm" variant="danger" onClick={async () => { await examConductApi.proctorAction(a.id, { action: "disqualify", reason: "Policy violation" }); const r = await examConductApi.examAttempts(proctorExam!.id); setExamAttempts(r.items ?? []); }}>Disqualify</Button>
              </div>
            </Card>
          ))}
        </div>
      </Modal>
    </div>
  );
}

/* ==================== Question Bank Tab ==================== */

function QuestionBankTab({ onNotify }: { onNotify: (k: "success" | "error", t: string) => void }) {
  const [items, setItems] = useState<Question[]>([]);
  const [form, setForm] = useState({ type: "mcq_single" as Question["type"], prompt: "", subject: "", difficulty: "easy" as "easy" | "medium" | "hard", marks: 2, negativeMarks: 0.5, optA: "", optB: "", optC: "", correctIdx: 0 });

  const load = useCallback(() => {
    examManageApi.listQuestions({ limit: 100 }).then((r) => setItems(r.items ?? [])).catch((e) => onNotify("error", (e as Error).message));
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <Card className="p-5 space-y-3">
        <div className="font-display text-base font-bold">Add Question</div>
        <div className="grid gap-3 sm:grid-cols-4">
          <select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Question["type"] })}>
            {["mcq_single", "mcq_multi", "true_false", "short_answer", "long_answer", "coding"].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className={inputCls} placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <input className={inputCls} type="number" placeholder="Marks" value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} />
          <select className={inputCls} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as "easy" | "medium" | "hard" })}>
            <option value="easy">easy</option><option value="medium">medium</option><option value="hard">hard</option>
          </select>
        </div>
        <input className={inputCls} placeholder="Question prompt..." value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
        {(form.type === "mcq_single" || form.type === "mcq_multi" || form.type === "true_false") && (
          <div className="grid gap-2 sm:grid-cols-3">
            <input className={inputCls} placeholder={form.type === "true_false" ? "True" : "Option A (correct)"} value={form.optA} onChange={(e) => setForm({ ...form, optA: e.target.value })} />
            <input className={inputCls} placeholder={form.type === "true_false" ? "False" : "Option B"} value={form.optB} onChange={(e) => setForm({ ...form, optB: e.target.value })} />
            {form.type !== "true_false" && <input className={inputCls} placeholder="Option C (optional)" value={form.optC} onChange={(e) => setForm({ ...form, optC: e.target.value })} />}
          </div>
        )}
        <div className="flex justify-end">
          <Button
            icon={Plus}
            onClick={async () => {
              const isObj = form.type === "mcq_single" || form.type === "mcq_multi" || form.type === "true_false";
              const options = isObj
                ? [
                    { text: form.optA || (form.type === "true_false" ? "True" : "Option A"), isCorrect: true },
                    { text: form.optB || (form.type === "true_false" ? "False" : "Option B"), isCorrect: false },
                    ...(form.optC ? [{ text: form.optC, isCorrect: false }] : []),
                  ]
                : undefined;
              try {
                await examManageApi.createQuestion({ type: form.type, prompt: form.prompt, subject: form.subject, difficulty: form.difficulty, marks: form.marks, negativeMarks: form.negativeMarks, options });
                setForm({ ...form, prompt: "", optA: "", optB: "", optC: "" });
                onNotify("success", "Question added.");
                load();
              } catch (e) {
                onNotify("error", (e as Error).message);
              }
            }}
          >
            Add Question
          </Button>
        </div>
      </Card>

      <div className="space-y-2">
        {items.map((q) => (
          <Card key={q.id} className="flex items-start justify-between gap-3 p-4 text-sm">
            <div>
              <div className="font-semibold">{q.prompt}</div>
              <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-muted">
                <Badge tone="brand">{q.type}</Badge>
                {q.difficulty && <Badge tone="muted">{q.difficulty}</Badge>}
                {q.subject && <span>{q.subject}</span>}
                <span>· {q.marks}m</span>
              </div>
            </div>
            <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await examManageApi.deleteQuestion(q.id); load(); }} />
          </Card>
        ))}
      </div>
    </div>
  );
}
