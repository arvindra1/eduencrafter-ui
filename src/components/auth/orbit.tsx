"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  Bot,
  Boxes,
  Brain,
  CircuitBoard,
  Cloud,
  Code2,
  Database,
  Drone,
  Glasses,
  Infinity as InfinityIcon,
  Network,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
} from "lucide-react";
import { BrandMark } from "../branding";
import { usePortal } from "./portal-context";

type Orb = { icon: React.ElementType; label: string; a: number; hot?: boolean };

const rings: { inset: string; duration: number; reverse?: boolean; items: Orb[] }[] = [
  {
    inset: "27%",
    duration: 26,
    items: [
      { icon: Cloud, label: "Cloud", a: 0 },
      { icon: Brain, label: "AI & ML", a: 90, hot: true },
      { icon: ShieldCheck, label: "Security", a: 180 },
      { icon: Wifi, label: "IoT", a: 270, hot: true },
    ],
  },
  {
    inset: "14%",
    duration: 40,
    reverse: true,
    items: [
      { icon: Code2, label: "Full Stack", a: 20 },
      { icon: InfinityIcon, label: "DevOps", a: 92 },
      { icon: Bot, label: "Robotics", a: 164, hot: true },
      { icon: Database, label: "Data Science", a: 236 },
      { icon: Sparkles, label: "Gen AI", a: 308, hot: true },
    ],
  },
  {
    inset: "1%",
    duration: 64,
    items: [
      { icon: CircuitBoard, label: "Embedded", a: 10 },
      { icon: Boxes, label: "Blockchain", a: 70, hot: true },
      { icon: Glasses, label: "AR / VR", a: 130 },
      { icon: Network, label: "Networking", a: 190 },
      { icon: Smartphone, label: "Mobile", a: 250, hot: true },
      { icon: Drone, label: "Drones", a: 310 },
    ],
  },
];

const pos = (a: number) => {
  const r = (a * Math.PI) / 180;
  // rounded so the server and browser render identical strings (no hydration mismatch)
  return { x: +(50 + 50 * Math.cos(r)).toFixed(3), y: +(50 + 50 * Math.sin(r)).toFixed(3) };
};

function Ring({ inset, duration, reverse, items }: (typeof rings)[number]) {
  const spin = reverse ? "orbit-rev" : "orbit";
  const counter = reverse ? "orbit" : "orbit-rev";
  return (
    <div className="absolute" style={{ inset }}>
      {/* ring line + comet trail */}
      <div className="absolute inset-0 rounded-full border border-line/80" />
      <div
        className="absolute inset-0 rounded-full [mask:radial-gradient(farthest-side,transparent_calc(100%-2px),#000_0)]"
        style={{
          background: `conic-gradient(from 0deg, transparent 0 70%, rgb(var(${reverse ? "--glow-accent" : "--glow"}) / 0.9), transparent 72%)`,
          animation: `${spin} ${duration / 2}s linear infinite`,
        }}
      />
      <div className="absolute inset-0" style={{ animation: `${spin} ${duration}s linear infinite` }}>
        {/* data beams from the core to each node */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          {items.map((it, i) => {
            const p = pos(it.a);
            return (
              <line
                key={it.label}
                x1="50"
                y1="50"
                x2={p.x}
                y2={p.y}
                stroke={`rgb(var(${it.hot ? "--glow-accent" : "--glow"}))`}
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeDasharray="4 6"
                vectorEffect="non-scaling-stroke"
                style={{ animation: `dash-flow ${2 + (i % 3) * 0.6}s linear infinite` }}
              />
            );
          })}
        </svg>
        {items.map((it) => {
          const p = pos(it.a);
          return (
            <div key={it.label} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <div style={{ animation: `${counter} ${duration}s linear infinite` }}>
                <div
                  title={it.label}
                  className="group flex items-center gap-1.5 rounded-xl border border-line bg-surface/95 p-1 shadow-lg shadow-black/5 backdrop-blur transition-transform duration-300 hover:scale-110 sm:rounded-2xl sm:p-1.5 sm:pr-2.5"
                >
                  <span
                    className={`grid size-7 place-items-center rounded-lg text-white sm:size-8 sm:rounded-xl ${
                      it.hot ? "bg-accent-gradient" : "bg-brand-gradient"
                    }`}
                  >
                    <it.icon className="size-3.5 sm:size-4" />
                  </span>
                  <span className="hidden whitespace-nowrap text-[11px] font-semibold sm:block">{it.label}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


/** The website's orbiting-domains visual, reused for the portal's auth screens. */
export function Orbit() {
  const portal = usePortal();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [10, -10]), { stiffness: 110, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-10, 10]), { stiffness: 110, damping: 18 });

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[520px] [perspective:1400px]"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <motion.div style={{ rotateX: rx, rotateY: ry }} className="relative size-full [transform-style:preserve-3d]">
        <div aria-hidden className="absolute inset-[18%] rounded-full bg-brand/15 blur-3xl" />
        <div aria-hidden className="absolute inset-[30%] animate-pulse rounded-full bg-accent/15 blur-3xl" />
        {rings.map((r) => (
          <Ring key={r.inset} {...r} />
        ))}
        <div className="absolute left-1/2 top-1/2 -ml-14 -mt-14 sm:-ml-16 sm:-mt-16">
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-brand/30" />
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-accent/30 [animation-delay:1.2s]" />
          <div className="relative size-28 rounded-full p-[3px] sm:size-32">
            <div
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{
                background: "conic-gradient(from 0deg, var(--brand), var(--brand-2), var(--accent), var(--accent-2), var(--brand))",
                animation: "orbit 6s linear infinite",
              }}
            />
            <div className="relative grid size-full place-items-center rounded-full bg-surface shadow-[0_20px_60px_-15px_rgb(var(--glow)/0.7)]">
              <BrandMark branding={portal?.branding} className="size-16 sm:size-20" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
