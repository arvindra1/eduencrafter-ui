"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  FlaskConical,
  Lock,
  PlayCircle,
  Radio,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { Counter } from "../motion";
import { useUser } from "./session";
import { achievements, assessments, continueLearning, kpis, skills, upcoming, weeklyHours } from "@/lib/dashboard-data";

const ease = [0.22, 1, 0.36, 1] as const;
const card = "rounded-3xl border border-line bg-surface";

function Panel({ title, action, children, className = "", delay = 0, icon: Icon }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string; delay?: number; icon?: React.ElementType }) {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay, ease }} className={`${card} p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          {Icon && <Icon className="size-5 text-brand" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </motion.section>
  );
}

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 26 - 2}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-10 w-full">
      <defs>
        <linearGradient id="spk" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--brand-2)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--brand-2)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.polygon points={`0,30 ${pts} 100,30`} fill="url(#spk)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} />
      <motion.polyline points={pts} fill="none" stroke="var(--brand)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease }} />
    </svg>
  );
}

const kpiStyle: Record<string, { icon: React.ElementType; cls: string }> = {
  courses: { icon: BookOpen, cls: "bg-brand-gradient" },
  hours: { icon: Clock, cls: "bg-brand-gradient" },
  labs: { icon: FlaskConical, cls: "bg-accent-gradient" },
  streak: { icon: Flame, cls: "bg-accent-gradient" },
};

function greeting(h: number) {
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function Dashboard() {
  const user = useUser();
  const [hello, setHello] = useState("Welcome back");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHello(greeting(new Date().getHours()));
  }, []);
  const maxH = Math.max(...weeklyHours.map((w) => w.h));
  const totalH = weeklyHours.reduce((a, w) => a + w.h, 0);
  const goal = 15;
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const first = user.name.split(" ")[0];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* welcome banner */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="relative overflow-hidden rounded-3xl bg-[#071330] p-6 text-white sm:p-8">
        <div aria-hidden className="absolute inset-0 bg-brand-gradient animate-gradient opacity-95" />
        <div aria-hidden className="absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:32px_32px] animate-grid mask-radial" />
        <div aria-hidden className="absolute -right-10 -top-16 size-72 animate-blob rounded-full bg-accent/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-20 left-1/3 size-60 animate-blob rounded-full bg-white/15 blur-3xl [animation-delay:-6s]" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Flame className="size-3.5 text-amber-300" /> 12-day learning streak
            </div>
            <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              {hello}, {first}! 👋
            </h2>
            <p className="mt-2 max-w-xl text-white/85">You&apos;re 64% through Cloud Computing Architect. Finish today&apos;s lesson to stay on track for your capstone.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/courses/cloud-computing-architect" className="group inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#0b1730] shadow-xl transition-transform hover:-translate-y-0.5">
                <PlayCircle className="size-4" /> Resume lesson <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link href="/live-classes" className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold backdrop-blur hover:bg-white/20">
                <Radio className="size-4" /> Live at 7:00 PM
              </Link>
            </div>
          </div>
          {/* weekly goal ring */}
          <div className="flex items-center gap-5 rounded-3xl bg-white/10 p-5 backdrop-blur">
            <div className="relative size-28">
              <svg viewBox="0 0 36 36" className="size-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="3" />
                <motion.circle cx="18" cy="18" r="15.9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: Math.min(totalH / goal, 1) }} transition={{ duration: 1.4, ease, delay: 0.3 }} />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <div className="font-display text-2xl font-extrabold">{totalH.toFixed(1)}h</div>
                  <div className="text-[10px] text-white/75">of {goal}h goal</div>
                </div>
              </div>
            </div>
            <div className="text-sm">
              <div className="flex items-center gap-1.5 font-bold"><Target className="size-4" /> Weekly goal</div>
              <div className="mt-1 text-white/80">{Math.max(goal - totalH, 0).toFixed(1)}h to go</div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(4,minmax(0,1fr))]">
        {kpis.map((k, i) => {
          const s = kpiStyle[k.key];
          return (
            <motion.div
              key={k.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.07, ease }}
              whileHover={{ y: -4 }}
              className={`${card} group relative overflow-hidden p-5`}
            >
              <div aria-hidden className="absolute -right-10 -top-10 size-32 rounded-full bg-brand/10 blur-2xl transition-transform duration-700 group-hover:scale-150" />
              <div className="relative flex items-start justify-between">
                <div>
                  <div className="text-sm font-medium text-muted">{k.label}</div>
                  <div className="mt-1 font-display text-3xl font-extrabold">
                    <Counter value={`${k.value}${k.suffix}`} />
                  </div>
                </div>
                <span className={`grid size-11 place-items-center rounded-2xl text-white shadow-lg ${s.cls}`}>
                  <s.icon className="size-5" />
                </span>
              </div>
              <div className="relative mt-3">
                <Sparkline data={k.spark} />
              </div>
              <div className="relative mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">{k.delta}</div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        {/* continue learning */}
        <Panel title="Continue learning" icon={BookOpen} delay={0.2} action={<Link href="/courses" className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline">All courses <ArrowUpRight className="size-4" /></Link>}>
          <div className="space-y-4">
            {continueLearning.map((c, i) => (
              <motion.div
                key={c.slug}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.08 }}
                className="group flex flex-col gap-4 rounded-2xl border border-line p-3 transition-all hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_16px_40px_-24px_rgb(var(--glow)/0.6)] sm:flex-row sm:items-center"
              >
                <div className="relative h-36 overflow-hidden rounded-xl sm:h-24 sm:w-40 sm:shrink-0">
                  <Image src={`/courses/${c.slug}.webp`} alt="" fill sizes="(min-width:640px) 160px, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  <span className="absolute left-2 top-2 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">{c.category}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-brand">{c.module}</div>
                  <div className="truncate font-display font-bold">{c.title}</div>
                  <div className="mt-0.5 truncate text-sm text-muted">Next: {c.next}</div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                      <motion.div className="h-full rounded-full bg-accent-gradient" initial={{ width: 0 }} animate={{ width: `${c.progress}%` }} transition={{ duration: 1.2, delay: 0.4 + i * 0.1, ease }} />
                    </div>
                    <span className="w-10 text-right text-sm font-bold">{c.progress}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <span className="text-xs text-muted">{c.left}</span>
                  <Link href={`/courses/${c.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105">
                    <PlayCircle className="size-4" /> Resume
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </Panel>

        {/* upcoming */}
        <Panel title="Upcoming live classes" icon={CalendarClock} delay={0.25} action={<Link href="/schedule" className="text-sm font-semibold text-brand hover:underline">Schedule</Link>}>
          <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[19px] before:top-2 before:w-0.5 before:bg-line">
            {upcoming.map((u, i) => (
              <motion.li key={u.title} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.08 }} className="relative flex gap-4">
                <span className={`relative z-10 grid size-10 shrink-0 place-items-center rounded-xl text-white ${u.live ? "bg-accent-gradient" : "bg-brand-gradient"}`}>
                  {u.live && <span className="absolute inset-0 animate-pulse-ring rounded-xl bg-accent/50" />}
                  <Radio className="relative size-4" />
                </span>
                <div className="min-w-0 flex-1 rounded-2xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-muted">{u.when} · {u.time}</span>
                    {u.live && (
                      <span className="flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 font-bold text-red-500">
                        <span className="size-1.5 animate-pulse rounded-full bg-red-500" /> Today
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate font-semibold">{u.title}</div>
                  <div className="truncate text-xs text-muted">{u.course} · {u.mentor}</div>
                </div>
              </motion.li>
            ))}
          </ol>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]">
        {/* weekly chart */}
        <Panel title="This week" icon={Clock} delay={0.3} action={<span className="text-sm font-bold">{totalH.toFixed(1)}h</span>}>
          <div className="flex h-48 items-end gap-2 sm:gap-3">
            {weeklyHours.map((w, i) => {
              const today = i === 5;
              return (
                <div key={w.d} className="relative flex h-full flex-1 flex-col items-center justify-end gap-2" onMouseEnter={() => setHoverDay(i)} onMouseLeave={() => setHoverDay(null)}>
                  {hoverDay === i && (
                    <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="absolute -top-1 z-10 rounded-lg bg-fg px-2 py-1 text-[11px] font-bold text-bg">
                      {w.h}h
                    </motion.span>
                  )}
                  <motion.div
                    className={`w-full max-w-10 cursor-pointer rounded-xl ${today ? "bg-accent-gradient" : "bg-brand-gradient"} ${hoverDay !== null && hoverDay !== i ? "opacity-40" : ""} transition-opacity`}
                    initial={{ height: 0 }}
                    animate={{ height: `${(w.h / maxH) * 78}%` }}
                    transition={{ duration: 0.9, delay: 0.4 + i * 0.06, ease }}
                  />
                  <span className={`text-xs font-semibold ${today ? "text-accent" : "text-muted"}`}>{w.d}</span>
                </div>
              );
            })}
          </div>
        </Panel>

        {/* skills */}
        <Panel title="Skill progress" icon={Sparkles} delay={0.35}>
          <div className="space-y-4">
            {skills.map((s, i) => (
              <div key={s.l}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{s.l}</span>
                  <span className="font-bold">{s.v}%</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surface-2">
                  <motion.div className={`h-full rounded-full ${s.v < 40 ? "bg-accent-gradient" : "bg-brand-gradient"}`} initial={{ width: 0 }} animate={{ width: `${s.v}%` }} transition={{ duration: 1, delay: 0.45 + i * 0.07, ease }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* assessments + achievements */}
        <Panel title="Assessments" icon={Trophy} delay={0.4} className="lg:col-span-2 xl:col-span-1" action={<Link href="/assessments" className="text-sm font-semibold text-brand hover:underline">View all</Link>}>
          <ul className="space-y-3">
            {assessments.map((a) => (
              <li key={a.title} className="flex items-center gap-3 rounded-2xl border border-line p-3">
                {a.status === "passed" ? (
                  <span className="relative grid size-12 shrink-0 place-items-center">
                    <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                      <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--line)" strokeWidth="3" />
                      <motion.circle cx="18" cy="18" r="15.9" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: (a.score ?? 0) / 100 }} transition={{ duration: 1.2, delay: 0.5 }} />
                    </svg>
                    <span className="text-xs font-extrabold">{a.score}</span>
                  </span>
                ) : (
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
                    <CalendarClock className="size-5" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{a.title}</div>
                  <div className="text-xs text-muted">{a.date}</div>
                </div>
                {a.status === "passed" ? (
                  <CheckCircle2 className="size-5 text-emerald-500" />
                ) : (
                  <Link href="/assessments" className="rounded-full bg-accent-gradient px-3 py-1.5 text-xs font-bold text-white">Start</Link>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-line pt-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold"><Award className="size-4 text-accent" /> Achievements</div>
            <div className="flex flex-wrap gap-2">
              {achievements.map((b, i) => (
                <motion.span
                  key={b.name}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.07, type: "spring" }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${b.earned ? "bg-brand/10 text-brand" : "bg-surface-2 text-muted"}`}
                >
                  {b.earned ? <Award className="size-3.5" /> : <Lock className="size-3.5" />} {b.name}
                </motion.span>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <p className="pb-2 text-center text-xs text-muted">Showing sample data. Live progress appears once the learning services are connected.</p>
    </div>
  );
}
