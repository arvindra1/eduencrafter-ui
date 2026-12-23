"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  FolderPlus,
  Globe2,
  GraduationCap,
  Play,
  Plus,
  Settings2,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  courseFetchApi,
  courseManageApi,
  type Course,
  type CourseCategory,
  type Enrollment,
  type Lesson,
  type LessonProgress,
} from "@/lib/services-api";
import { fmtINR, roleCaps } from "@/lib/roles";
import { useSession } from "../session";
import {
  Badge,
  Button,
  Card,
  Confirm,
  Empty,
  Field,
  fmtDate,
  inputCls,
  Loading,
  Modal,
  Notice,
  PageHeader,
  SearchBox,
  Select,
  Stats,
  Tabs,
  Toggle,
  Toolbar,
  type TabDef,
} from "../kit";
import { RazorpayCheckoutModal } from "./razorpay-checkout";

export function CoursesPage() {
  const { session } = useSession();
  const caps = roleCaps(session);

  const tabs: TabDef[] = [
    { key: "catalog", label: "Catalog", icon: Globe2 },
    { key: "my", label: "My Courses", icon: GraduationCap },
    { key: "bookmarks", label: "Bookmarks", icon: Bookmark },
    ...(caps.canManageCourses ? [{ key: "manage", label: "Manage Courses", icon: Settings2 }] : []),
    ...(caps.canManageCourses ? [{ key: "categories", label: "Categories", icon: FolderPlus }] : []),
  ];

  const [tab, setTab] = useState("catalog");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [checkoutCourse, setCheckoutCourse] = useState<Course | null>(null);
  const [playerCourseId, setPlayerCourseId] = useState<string | null>(null);
  const notify = useCallback((kind: "success" | "error", text: string) => setNotice({ kind, text }), []);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        icon={BookOpen}
        title="Courses"
        sub={caps.canManageCourses ? "Browse catalog, learn, and author courses, modules, lessons, and enrollments" : "Discover programs, enroll, and track your learning progress"}
      />
      {notice && <Notice kind={notice.kind} onClose={() => setNotice(null)}>{notice.text}</Notice>}
      <Tabs id="courses" tabs={tabs} value={tab} onChange={setTab} />

      {tab === "catalog" && (
        <CatalogTab
          onEnroll={(c) => setCheckoutCourse(c)}
          onOpenPlayer={(id) => setPlayerCourseId(id)}
          onNotify={notify}
        />
      )}
      {tab === "my" && <MyCoursesTab onOpenPlayer={(id) => setPlayerCourseId(id)} />}
      {tab === "bookmarks" && <BookmarksTab onEnroll={(c) => setCheckoutCourse(c)} onNotify={notify} />}
      {tab === "manage" && caps.canManageCourses && <ManageCoursesTab onNotify={notify} />}
      {tab === "categories" && caps.canManageCourses && <CategoriesTab onNotify={notify} />}

      <RazorpayCheckoutModal
        course={checkoutCourse}
        userEmail={session.user.email}
        userName={session.user.name}
        onClose={() => setCheckoutCourse(null)}
        onSuccess={(order) => {
          setNotice({ kind: "success", text: `Enrolled in ${order.courseTitle}!${order.invoiceNumber ? ` Invoice: ${order.invoiceNumber}` : ""}` });
          setTab("my");
        }}
      />

      {playerCourseId && (
        <CoursePlayerModal
          courseId={playerCourseId}
          onClose={() => setPlayerCourseId(null)}
          onNotify={notify}
        />
      )}
    </div>
  );
}

/* ==================== Catalog ==================== */

function CatalogTab({
  onEnroll,
  onOpenPlayer,
  onNotify,
}: {
  onEnroll: (c: Course) => void;
  onOpenPlayer: (id: string) => void;
  onNotify: (k: "success" | "error", t: string) => void;
}) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [cats, setCats] = useState<CourseCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [level, setLevel] = useState("");
  const [pricing, setPricing] = useState("");
  const [sort, setSort] = useState("popular");
  const [preview, setPreview] = useState<Course | null>(null);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, catRes, myRes] = await Promise.all([
        courseFetchApi.listPublic({ q: q || undefined, categoryId: categoryId || undefined, level: level || undefined, pricing: pricing || undefined, sort }),
        courseFetchApi.categories().catch(() => ({ items: [] as CourseCategory[] })),
        courseFetchApi.myCourses().catch(() => ({ items: [] })),
      ]);
      setCourses(cRes.items ?? []);
      setCats(catRes.items ?? []);
      setEnrolledIds(new Set((myRes.items ?? []).map((x) => x.course.id)));
    } catch (e) {
      onNotify("error", (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [q, categoryId, level, pricing, sort, onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleBookmark(id: string) {
    try {
      const r = await courseFetchApi.toggleBookmark(id);
      onNotify("success", r.bookmarked ? "Saved to bookmarks." : "Removed from bookmarks.");
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }

  return (
    <>
      <Toolbar>
        <SearchBox value={q} onChange={setQ} placeholder="Search courses..." />
        <Select value={categoryId} onChange={setCategoryId} label="Category" options={[{ value: "", label: "All categories" }, ...cats.map((c) => ({ value: c.id, label: `${c.name}${c.courseCount ? ` (${c.courseCount})` : ""}` }))]} />
        <Select value={level} onChange={setLevel} label="Level" options={[{ value: "", label: "All levels" }, { value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }, { value: "advanced", label: "Advanced" }]} />
        <Select value={pricing} onChange={setPricing} label="Pricing" options={[{ value: "", label: "All pricing" }, { value: "free", label: "Free" }, { value: "paid", label: "Paid" }]} />
        <Select value={sort} onChange={setSort} label="Sort" options={[{ value: "popular", label: "Most popular" }, { value: "newest", label: "Newest" }, { value: "price_asc", label: "Price: low to high" }, { value: "price_desc", label: "Price: high to low" }]} />
      </Toolbar>

      {loading ? (
        <Loading />
      ) : !courses.length ? (
        <Empty icon={BookOpen} title="No published courses found" sub="Try adjusting filters, or publish a course in Manage Courses." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => {
            const isEnrolled = enrolledIds.has(c.id);
            const effPrice = c.isFree ? 0 : c.discountPaise && c.discountPaise < c.pricePaise ? c.discountPaise : c.pricePaise;
            return (
              <Card key={c.id} className="flex flex-col overflow-hidden transition-all hover:border-brand/40">
                <div className="h-32 bg-brand-gradient p-5 text-white flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="accent">{c.categoryName || "Program"}</Badge>
                    <button onClick={() => toggleBookmark(c.id)} title="Bookmark" className="grid size-8 place-items-center rounded-full bg-white/15 hover:bg-white/25">
                      <Bookmark className="size-4" />
                    </button>
                  </div>
                  <div className="line-clamp-2 font-display text-lg font-extrabold leading-snug">{c.title}</div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="line-clamp-2 text-sm text-muted">{c.shortDescription || c.description || "Structured curriculum with hands-on lessons."}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                    {c.level && <Badge tone="muted">{c.level}</Badge>}
                    <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{c.durationMinutes || 0}m</span>
                    <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{c.enrolledCount || 0}</span>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-4">
                    <div>
                      <div className="font-display text-lg font-extrabold text-brand">{effPrice === 0 ? "Free" : fmtINR(effPrice, c.currency)}</div>
                      {!c.isFree && c.discountPaise && c.discountPaise < c.pricePaise ? (
                        <div className="text-xs text-muted line-through">{fmtINR(c.pricePaise, c.currency)}</div>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setPreview(c)}>Syllabus</Button>
                      {isEnrolled ? (
                        <Button size="sm" icon={Play} onClick={() => onOpenPlayer(c.id)}>Learn</Button>
                      ) : (
                        <Button size="sm" onClick={() => onEnroll(c)}>{effPrice === 0 ? "Enroll" : "Buy"}</Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.title ?? ""} sub={preview?.categoryName} wide>
        {preview && (
          <div className="space-y-4">
            <p className="text-sm text-muted">{preview.description || preview.shortDescription}</p>
            {preview.learningOutcomes?.length ? (
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">What you&apos;ll learn</h4>
                <ul className="space-y-1 text-sm">{preview.learningOutcomes.map((o, i) => <li key={i} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-emerald-500" />{o}</li>)}</ul>
              </div>
            ) : null}
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Curriculum</h4>
              {(preview.modules ?? []).map((m) => (
                <div key={m.id} className="mb-2 rounded-2xl border border-line p-3">
                  <div className="font-semibold">{m.title}</div>
                  <ul className="mt-2 space-y-1 text-xs text-muted">
                    {(m.lessons ?? []).map((l) => (
                      <li key={l.id} className="flex items-center justify-between">
                        <span>{l.title} <Badge tone="muted">{l.type}</Badge>{l.isPreview && <> <Badge tone="green">Preview</Badge></>}</span>
                        <span>{l.durationMinutes}m</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPreview(null)}>Close</Button>
              {enrolledIds.has(preview.id) ? (
                <Button icon={Play} onClick={() => { setPreview(null); onOpenPlayer(preview.id); }}>Open Player</Button>
              ) : (
                <Button onClick={() => { const c = preview; setPreview(null); onEnroll(c); }}>{preview.isFree ? "Enroll Free" : "Proceed to Checkout"}</Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ==================== My Courses ==================== */

function MyCoursesTab({ onOpenPlayer }: { onOpenPlayer: (id: string) => void }) {
  const [items, setItems] = useState<{ enrollment: Enrollment; course: Course }[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    courseFetchApi.myCourses().then((r) => setItems(r.items ?? [])).catch((e) => setErr((e as Error).message)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;
  if (err) return <Notice kind="error">{err}</Notice>;
  if (!items.length) return <Empty icon={GraduationCap} title="No enrolled courses yet" sub="Explore the Catalog tab to enroll in a course." />;

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ enrollment, course }) => (
        <Card key={enrollment.id} className="p-5">
          <div className="flex items-center justify-between gap-2">
            <Badge tone={enrollment.status === "completed" ? "green" : "brand"}>{enrollment.status}</Badge>
            <span className="text-xs text-muted">Enrolled {fmtDate(enrollment.enrolledAt)}</span>
          </div>
          <h3 className="mt-3 font-display text-lg font-bold">{course.title}</h3>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs"><span className="text-muted">Progress</span><span className="font-bold">{Math.round(enrollment.progressPct)}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-brand-gradient transition-all" style={{ width: `${Math.min(100, Math.round(enrollment.progressPct))}%` }} />
            </div>
          </div>
          <Button className="mt-4 w-full" icon={Play} onClick={() => onOpenPlayer(course.id)}>Continue Learning</Button>
        </Card>
      ))}
    </div>
  );
}

/* ==================== Bookmarks ==================== */

function BookmarksTab({ onEnroll, onNotify }: { onEnroll: (c: Course) => void; onNotify: (k: "success" | "error", t: string) => void }) {
  const [items, setItems] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    courseFetchApi.bookmarks().then((r) => setItems(r.items ?? [])).catch((e) => onNotify("error", (e as Error).message)).finally(() => setLoading(false));
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading />;
  if (!items.length) return <Empty icon={Bookmark} title="No bookmarks yet" sub="Tap the bookmark icon on any course in the catalog." />;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((c) => (
        <Card key={c.id} className="p-5">
          <div className="font-display text-lg font-bold">{c.title}</div>
          <p className="mt-1 line-clamp-2 text-sm text-muted">{c.shortDescription}</p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => onEnroll(c)}>{c.isFree ? "Enroll" : "Buy"}</Button>
            <Button size="sm" variant="secondary" onClick={async () => { await courseFetchApi.toggleBookmark(c.id); load(); }}>Remove</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ==================== Course Player ==================== */

function CoursePlayerModal({ courseId, onClose, onNotify }: { courseId: string; onClose: () => void; onNotify: (k: "success" | "error", t: string) => void }) {
  const [course, setCourse] = useState<Course | null>(null);
  const [progress, setProgress] = useState<Record<string, LessonProgress>>({});
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    courseFetchApi
      .learn(courseId)
      .then((res) => {
        setCourse(res.course);
        setPct(res.enrollment?.progressPct ?? 0);
        const map: Record<string, LessonProgress> = {};
        for (const p of res.progress ?? []) map[p.lessonId] = p;
        setProgress(map);
        const first = res.course.modules?.[0]?.lessons?.[0] ?? null;
        setActiveLesson(first);
      })
      .catch((e) => onNotify("error", (e as Error).message))
      .finally(() => setLoading(false));
  }, [courseId, onNotify]);

  async function toggleComplete(l: Lesson) {
    const done = !progress[l.id]?.completed;
    try {
      const r = await courseFetchApi.saveProgress(courseId, l.id, { completed: done, watchedSecs: done ? l.durationMinutes * 60 : 0, lastPosition: 0 });
      setProgress((prev) => ({ ...prev, [l.id]: r.progress }));
      setPct(r.courseProgressPct);
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }

  return (
    <Modal open onClose={onClose} title={course?.title ?? "Course Player"} sub={`Course progress: ${Math.round(pct)}%`} wide>
      {loading || !course ? (
        <Loading />
      ) : (
        <div className="grid gap-4 md:grid-cols-[1fr_240px]">
          <div className="space-y-4">
            {activeLesson ? (
              <Card className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="brand">{activeLesson.type}</Badge>
                  <span className="text-xs text-muted">{activeLesson.durationMinutes} min</span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold">{activeLesson.title}</h3>
                {activeLesson.contentUrl ? (
                  <div className="mt-4 rounded-2xl border border-line bg-surface-2/60 p-4 text-sm">
                    <div className="text-xs font-semibold text-muted">Content URL</div>
                    <a href={activeLesson.contentUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all font-semibold text-brand hover:underline">{activeLesson.contentUrl}</a>
                  </div>
                ) : null}
                {activeLesson.contentText ? (
                  <div className="mt-4 whitespace-pre-wrap rounded-2xl border border-line bg-bg/60 p-4 text-sm">{activeLesson.contentText}</div>
                ) : null}
                <div className="mt-4 flex justify-end">
                  <Button
                    variant={progress[activeLesson.id]?.completed ? "secondary" : "primary"}
                    icon={CheckCircle2}
                    onClick={() => toggleComplete(activeLesson)}
                  >
                    {progress[activeLesson.id]?.completed ? "Completed" : "Mark Complete"}
                  </Button>
                </div>
              </Card>
            ) : (
              <Empty icon={BookOpen} title="No lessons yet" />
            )}
          </div>
          <div className="max-h-[60vh] space-y-2 overflow-y-auto">
            {(course.modules ?? []).map((m) => (
              <div key={m.id} className="rounded-2xl border border-line p-2.5">
                <div className="px-1.5 text-xs font-bold">{m.title}</div>
                <div className="mt-1 space-y-1">
                  {(m.lessons ?? []).map((l) => {
                    const active = activeLesson?.id === l.id;
                    const done = !!progress[l.id]?.completed;
                    return (
                      <button
                        key={l.id}
                        onClick={() => setActiveLesson(l)}
                        className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs transition ${active ? "bg-brand/12 text-brand font-semibold" : "hover:bg-surface-2 text-muted"}`}
                      >
                        <CheckCircle2 className={`size-3.5 shrink-0 ${done ? "text-emerald-500" : "opacity-30"}`} />
                        <span className="truncate">{l.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ==================== Manage Courses (Tutor / Admin) ==================== */

function ManageCoursesTab({ onNotify }: { onNotify: (k: "success" | "error", t: string) => void }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [cats, setCats] = useState<CourseCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Course> | null>(null);
  const [curriculum, setCurriculum] = useState<Course | null>(null);
  const [enrollCourse, setEnrollCourse] = useState<Course | null>(null);
  const [delCourse, setDelCourse] = useState<Course | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, catRes] = await Promise.all([courseManageApi.listCourses({ limit: 100 }), courseManageApi.listCategories()]);
      setCourses(cRes.items ?? []);
      setCats(catRes.items ?? []);
    } catch (e) {
      onNotify("error", (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveCourse() {
    if (!editing) return;
    try {
      if (editing.id) await courseManageApi.updateCourse(editing.id, editing);
      else await courseManageApi.createCourse(editing);
      onNotify("success", editing.id ? "Course updated." : "Course created.");
      setEditing(null);
      load();
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }

  return (
    <>
      <Stats
        items={[
          { label: "Total Courses", value: courses.length, icon: BookOpen },
          { label: "Published", value: courses.filter((c) => c.status === "published").length, icon: Globe2 },
          { label: "Total Enrollments", value: courses.reduce((s, c) => s + (c.enrolledCount || 0), 0), icon: Users },
        ]}
      />
      <Toolbar>
        <div className="flex-1" />
        <Button
          icon={Plus}
          onClick={() =>
            setEditing({ title: "", shortDescription: "", description: "", level: "beginner", language: "English", visibility: "public", isFree: false, currency: "INR", pricePaise: 0, discountPaise: 0, featured: false })
          }
        >
          New Course
        </Button>
      </Toolbar>

      {loading ? (
        <Loading />
      ) : !courses.length ? (
        <Empty icon={BookOpen} title="No courses yet" sub="Create your first course to get started." />
      ) : (
        <div className="space-y-3">
          {courses.map((c) => (
            <Card key={c.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold">{c.title}</span>
                  <Badge tone={c.status === "published" ? "green" : c.status === "archived" ? "muted" : "accent"}>{c.status}</Badge>
                  <Badge tone="muted">{c.visibility}</Badge>
                </div>
                <div className="mt-1 text-xs text-muted">
                  {c.isFree ? "Free" : fmtINR(c.discountPaise || c.pricePaise, c.currency)} · {c.modules?.length ?? 0} modules · {c.enrolledCount || 0} enrolled · ID: <code>{c.id}</code>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" icon={Edit3} onClick={() => setEditing(c)}>Edit</Button>
                <Button size="sm" variant="secondary" icon={BookOpen} onClick={() => setCurriculum(c)}>Curriculum</Button>
                <Button size="sm" variant="secondary" icon={Users} onClick={() => setEnrollCourse(c)}>Enrollments</Button>
                {c.status !== "published" ? (
                  <Button size="sm" onClick={async () => { await courseManageApi.publishCourse(c.id); onNotify("success", "Published."); load(); }}>Publish</Button>
                ) : (
                  <Button size="sm" variant="secondary" onClick={async () => { await courseManageApi.unpublishCourse(c.id); onNotify("success", "Moved to draft."); load(); }}>Unpublish</Button>
                )}
                <Button size="sm" variant="ghost" icon={Copy} onClick={async () => { await courseManageApi.duplicateCourse(c.id); onNotify("success", "Duplicated."); load(); }} />
                <Button size="sm" variant="ghost" icon={Archive} onClick={async () => { await courseManageApi.archiveCourse(c.id); onNotify("success", "Archived."); load(); }} />
                <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDelCourse(c)} />
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit Course" : "Create Course"}
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={saveCourse}>Save Course</Button>
          </>
        }
      >
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><input className={inputCls} value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></Field>
            <Field label="Slug (optional)"><input className={inputCls} value={editing.slug ?? ""} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></Field>
            <Field label="Category">
              <select className={inputCls} value={editing.categoryId ?? ""} onChange={(e) => {
                const cat = cats.find((x) => x.id === e.target.value);
                setEditing({ ...editing, categoryId: e.target.value, categoryName: cat?.name ?? "" });
              }}>
                <option value="">None</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Level">
              <select className={inputCls} value={editing.level ?? "beginner"} onChange={(e) => setEditing({ ...editing, level: e.target.value })}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </Field>
            <Field label="Visibility">
              <select className={inputCls} value={editing.visibility ?? "public"} onChange={(e) => setEditing({ ...editing, visibility: e.target.value as Course["visibility"] })}>
                <option value="public">Public</option>
                <option value="org_only">Org Only</option>
                <option value="private">Private</option>
              </select>
            </Field>
            <Field label="Language"><input className={inputCls} value={editing.language ?? "English"} onChange={(e) => setEditing({ ...editing, language: e.target.value })} /></Field>
            <div className="sm:col-span-2">
              <Toggle checked={!!editing.isFree} onChange={(v) => setEditing({ ...editing, isFree: v })} label="Free course" sub="Learners enroll without payment." />
            </div>
            {!editing.isFree && (
              <>
                <Field label="Price (INR)"><input className={inputCls} type="number" value={Math.round((editing.pricePaise ?? 0) / 100)} onChange={(e) => setEditing({ ...editing, pricePaise: Math.max(0, Number(e.target.value)) * 100 })} /></Field>
                <Field label="Discount Price (INR, optional)"><input className={inputCls} type="number" value={Math.round((editing.discountPaise ?? 0) / 100)} onChange={(e) => setEditing({ ...editing, discountPaise: Math.max(0, Number(e.target.value)) * 100 })} /></Field>
              </>
            )}
            <div className="sm:col-span-2"><Field label="Short Description"><input className={inputCls} value={editing.shortDescription ?? ""} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Field label="Full Description"><textarea className={inputCls} rows={3} value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Toggle checked={!!editing.featured} onChange={(v) => setEditing({ ...editing, featured: v })} label="Featured course" sub="Highlight in public featured listings." /></div>
          </div>
        )}
      </Modal>

      {curriculum && <CurriculumModal course={curriculum} onClose={() => { setCurriculum(null); load(); }} onNotify={onNotify} />}
      {enrollCourse && <EnrollmentsModal course={enrollCourse} onClose={() => { setEnrollCourse(null); load(); }} onNotify={onNotify} />}

      <Confirm
        open={!!delCourse}
        onClose={() => setDelCourse(null)}
        title="Delete course?"
        message={<>Soft-delete <b>{delCourse?.title}</b>? It will be archived and hidden from the catalog.</>}
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          if (!delCourse) return;
          try {
            await courseManageApi.deleteCourse(delCourse.id);
            onNotify("success", "Course deleted.");
            setDelCourse(null);
            load();
          } catch (e) {
            onNotify("error", (e as Error).message);
          }
        }}
      />
    </>
  );
}

function CurriculumModal({ course, onClose, onNotify }: { course: Course; onClose: () => void; onNotify: (k: "success" | "error", t: string) => void }) {
  const [c, setC] = useState<Course>(course);
  const [modTitle, setModTitle] = useState("");
  const [lessonForm, setLessonForm] = useState<{ modId: string; title: string; type: Lesson["type"]; contentUrl: string; contentText: string; durationMinutes: number; isPreview: boolean } | null>(null);

  const reload = async () => {
    const fresh = await courseManageApi.getCourse(c.id);
    setC(fresh);
  };

  return (
    <Modal open onClose={onClose} title={`Curriculum: ${c.title}`} wide>
      <div className="space-y-4">
        <div className="flex gap-2">
          <input className={inputCls} value={modTitle} onChange={(e) => setModTitle(e.target.value)} placeholder="New module title..." />
          <Button
            icon={Plus}
            onClick={async () => {
              if (!modTitle.trim()) return;
              try {
                await courseManageApi.addModule(c.id, { title: modTitle.trim() });
                setModTitle("");
                await reload();
              } catch (e) {
                onNotify("error", (e as Error).message);
              }
            }}
          >
            Add Module
          </Button>
        </div>

        {(c.modules ?? []).map((m) => (
          <Card key={m.id} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold">{m.title}</div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="secondary" icon={Plus} onClick={() => setLessonForm({ modId: m.id, title: "", type: "video", contentUrl: "", contentText: "", durationMinutes: 15, isPreview: false })}>Lesson</Button>
                <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await courseManageApi.deleteModule(c.id, m.id); await reload(); }} />
              </div>
            </div>
            <div className="mt-2 space-y-1.5">
              {(m.lessons ?? []).map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{l.title}</span>
                    <Badge tone="muted">{l.type}</Badge>
                    <span>{l.durationMinutes}m</span>
                    {l.isPreview && <Badge tone="green">Preview</Badge>}
                  </div>
                  <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await courseManageApi.deleteLesson(c.id, m.id, l.id); await reload(); }} />
                </div>
              ))}
            </div>
          </Card>
        ))}

        {lessonForm && (
          <Card className="border-brand/40 p-4 space-y-3">
            <div className="font-bold text-sm">Add Lesson</div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title"><input className={inputCls} value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} /></Field>
              <Field label="Type">
                <select className={inputCls} value={lessonForm.type} onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value as Lesson["type"] })}>
                  {["video", "article", "live_class", "lab", "assessment", "resource"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Duration (min)"><input className={inputCls} type="number" value={lessonForm.durationMinutes} onChange={(e) => setLessonForm({ ...lessonForm, durationMinutes: Number(e.target.value) })} /></Field>
              <Field label="Content URL"><input className={inputCls} value={lessonForm.contentUrl} onChange={(e) => setLessonForm({ ...lessonForm, contentUrl: e.target.value })} /></Field>
              <div className="sm:col-span-2"><Field label="Article/Text Content"><textarea className={inputCls} rows={2} value={lessonForm.contentText} onChange={(e) => setLessonForm({ ...lessonForm, contentText: e.target.value })} /></Field></div>
              <div className="sm:col-span-2"><Toggle checked={lessonForm.isPreview} onChange={(v) => setLessonForm({ ...lessonForm, isPreview: v })} label="Free preview lesson" /></div>
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => setLessonForm(null)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  try {
                    await courseManageApi.addLesson(c.id, lessonForm.modId, lessonForm);
                    setLessonForm(null);
                    await reload();
                  } catch (e) {
                    onNotify("error", (e as Error).message);
                  }
                }}
              >
                Save Lesson
              </Button>
            </div>
          </Card>
        )}
      </div>
    </Modal>
  );
}

function EnrollmentsModal({ course, onClose, onNotify }: { course: Course; onClose: () => void; onNotify: (k: "success" | "error", t: string) => void }) {
  const [items, setItems] = useState<Enrollment[]>([]);
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await courseManageApi.listEnrollments(course.id);
      setItems(r.items ?? []);
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }, [course.id, onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Modal open onClose={onClose} title={`Enrollments: ${course.title}`} wide>
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-4">
          <input className={inputCls} placeholder="User ID *" value={userId} onChange={(e) => setUserId(e.target.value)} />
          <input className={inputCls} placeholder="Name" value={userName} onChange={(e) => setUserName(e.target.value)} />
          <input className={inputCls} placeholder="Email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} />
          <Button
            icon={UserPlus}
            onClick={async () => {
              if (!userId.trim()) return;
              try {
                await courseManageApi.manualEnroll(course.id, { userId: userId.trim(), userName, userEmail });
                setUserId(""); setUserName(""); setUserEmail("");
                await load();
                onNotify("success", "User enrolled.");
              } catch (e) {
                onNotify("error", (e as Error).message);
              }
            }}
          >
            Enroll
          </Button>
        </div>

        <div className="space-y-2">
          {items.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line p-3 text-sm">
              <div>
                <div className="font-semibold">{e.userName || e.userId} <Badge tone="muted">{e.source}</Badge></div>
                <div className="text-xs text-muted">{e.userEmail || e.userId} · {Math.round(e.progressPct)}% progress</div>
              </div>
              <select
                className="rounded-lg border border-line bg-surface px-2 py-1 text-xs"
                value={e.status}
                onChange={async (ev) => {
                  await courseManageApi.updateEnrollmentStatus(course.id, e.userId, ev.target.value as Enrollment["status"]);
                  await load();
                }}
              >
                <option value="active">active</option>
                <option value="completed">completed</option>
                <option value="suspended">suspended</option>
              </select>
            </div>
          ))}
          {!items.length && <p className="text-center text-sm text-muted py-6">No enrollments yet.</p>}
        </div>
      </div>
    </Modal>
  );
}

/* ==================== Categories ==================== */

function CategoriesTab({ onNotify }: { onNotify: (k: "success" | "error", t: string) => void }) {
  const [items, setItems] = useState<CourseCategory[]>([]);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await courseManageApi.listCategories();
      setItems(r.items ?? []);
    } catch (e) {
      onNotify("error", (e as Error).message);
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <input className={inputCls} placeholder="Category name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className={inputCls} placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <Button
            icon={Plus}
            onClick={async () => {
              if (!name.trim()) return;
              try {
                await courseManageApi.createCategory({ name: name.trim(), description: desc });
                setName(""); setDesc("");
                load();
                onNotify("success", "Category created.");
              } catch (e) {
                onNotify("error", (e as Error).message);
              }
            }}
          >
            Add Category
          </Button>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <Card key={c.id} className="flex items-center justify-between p-4">
            <div>
              <div className="font-bold">{c.name}</div>
              <div className="text-xs text-muted">{c.slug} · {c.description || "—"}</div>
            </div>
            <Button size="sm" variant="ghost" icon={Trash2} onClick={async () => { await courseManageApi.deleteCategory(c.id); load(); }} />
          </Card>
        ))}
      </div>
    </div>
  );
}
