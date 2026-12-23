"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Send, ShieldAlert } from "lucide-react";
import { examConductApi, type AttemptQuestion, type ExamAttempt } from "@/lib/services-api";
import { Badge, Button, Card, inputCls, Modal, Notice } from "../kit";

export function ExamRunnerModal({
  examId,
  resumeAttemptId,
  onClose,
  onFinished,
}: {
  examId?: string;
  resumeAttemptId?: string;
  onClose: () => void;
  onFinished: (attempt: ExamAttempt) => void;
}) {
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [questions, setQuestions] = useState<AttemptQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, { selectedOptions?: string[]; textAnswer?: string }>>({});
  const [remaining, setRemaining] = useState<number>(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const startedRef = useRef(false);

  const submitExam = useCallback(async (id: string) => {
    setBusy(true);
    try {
      const payload = Object.entries(answers).map(([questionId, v]) => ({ questionId, ...v }));
      if (payload.length > 0) {
        await examConductApi.saveAnswers(id, payload).catch(() => {});
      }
      const done = await examConductApi.submit(id);
      onFinished(done);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [answers, onFinished]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const req = resumeAttemptId ? examConductApi.getAttempt(resumeAttemptId) : examConductApi.start(examId!);
    req
      .then((res) => {
        setAttempt(res.attempt);
        setQuestions(res.questions ?? []);
        setRemaining(res.remainingSeconds);
        setTabSwitches(res.attempt.tabSwitchCount || 0);
        const initAns: Record<string, { selectedOptions?: string[]; textAnswer?: string }> = {};
        for (const [qid, a] of Object.entries(res.attempt.answers ?? {})) {
          initAns[qid] = { selectedOptions: a.selectedOptions, textAnswer: a.textAnswer };
        }
        setAnswers(initAns);
      })
      .catch((e) => setErr((e as Error).message));
  }, [examId, resumeAttemptId]);

  // Countdown timer
  useEffect(() => {
    if (!attempt || attempt.status !== "in_progress") return;
    const id = setInterval(() => {
      setRemaining((r) => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [attempt]);

  // Auto-save every 20 seconds
  useEffect(() => {
    if (!attempt || attempt.status !== "in_progress") return;
    const id = setInterval(() => {
      const payload = Object.entries(answers).map(([questionId, v]) => ({ questionId, ...v }));
      if (!payload.length) return;
      examConductApi
        .saveAnswers(attempt.id, payload)
        .then((r) => {
          setRemaining(r.remainingSeconds);
          setSavedMsg("Saved");
          setTimeout(() => setSavedMsg(""), 1500);
        })
        .catch(() => {});
    }, 20000);
    return () => clearInterval(id);
  }, [attempt, answers]);

  // Tab switch proctoring event logger
  useEffect(() => {
    if (!attempt || attempt.status !== "in_progress") return;
    const onVis = () => {
      if (document.hidden) {
        examConductApi
          .logEvent(attempt.id, "tab_switch", "Window hidden during exam")
          .then((r) => {
            setTabSwitches(r.tabSwitchCount);
            if (r.status !== "in_progress") {
              examConductApi.result(attempt.id).then(onFinished).catch(() => {});
            }
          })
          .catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [attempt, onFinished]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  return (
    <Modal open onClose={onClose} title={attempt?.examTitle ?? "Live Exam"} sub={attempt ? `Attempt #${attempt.attemptNumber} · Passing: ${attempt.passingMarks}/${attempt.totalMarks}` : "Starting session..."} wide>
      {err && <Notice kind="error" onClose={() => setErr("")}>{err}</Notice>}
      {attempt && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface-2/60 p-3 text-sm">
            <div className="flex items-center gap-2 font-mono font-bold">
              <Clock className={`size-4 ${remaining < 120 ? "text-red-500 animate-pulse" : "text-brand"}`} />
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
            <div className="flex items-center gap-2">
              {savedMsg && <Badge tone="green"><CheckCircle2 className="size-3" />{savedMsg}</Badge>}
              {tabSwitches > 0 && (
                <Badge tone="red"><ShieldAlert className="size-3" />Tab switches: {tabSwitches}{attempt.maxTabSwitches ? `/${attempt.maxTabSwitches}` : ""}</Badge>
              )}
              <Badge tone="muted">{Object.keys(answers).length}/{questions.length} answered</Badge>
            </div>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const cur = answers[q.id] ?? {};
              const isMulti = q.type === "mcq_multi";
              const isObj = q.type === "mcq_single" || q.type === "mcq_multi" || q.type === "true_false";
              return (
                <Card key={q.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold">Q{idx + 1}. {q.prompt}</div>
                    <Badge tone="muted">{q.marks}m{q.negativeMarks ? ` / -${q.negativeMarks}` : ""}</Badge>
                  </div>
                  {isObj ? (
                    <div className="mt-3 space-y-2">
                      {(q.options ?? []).map((o) => {
                        const checked = (cur.selectedOptions ?? []).includes(o.id);
                        return (
                          <label key={o.id} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-sm transition ${checked ? "border-brand bg-brand/8" : "border-line hover:border-brand/40"}`}>
                            <input
                              type={isMulti ? "checkbox" : "radio"}
                              name={q.id}
                              checked={checked}
                              onChange={() => {
                                setAnswers((prev) => {
                                  const existing = prev[q.id]?.selectedOptions ?? [];
                                  const next = isMulti
                                    ? checked ? existing.filter((x) => x !== o.id) : [...existing, o.id]
                                    : [o.id];
                                  return { ...prev, [q.id]: { ...prev[q.id], selectedOptions: next } };
                                });
                              }}
                            />
                            <span>{o.text}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <textarea
                      className={`${inputCls} mt-3`}
                      rows={q.type === "coding" ? 5 : 3}
                      value={cur.textAnswer ?? ""}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: { ...prev[q.id], textAnswer: e.target.value } }))}
                      placeholder={q.type === "coding" ? "Write your code here..." : "Type your answer..."}
                    />
                  )}
                </Card>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <span className="flex items-center gap-1.5 text-xs text-muted"><AlertTriangle className="size-3.5 text-amber-500" />Switching tabs is recorded for proctoring.</span>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose}>Close & Resume Later</Button>
              <Button icon={Send} loading={busy} onClick={() => submitExam(attempt.id)}>Submit Exam</Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
