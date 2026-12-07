import Image from "next/image";
import Link from "next/link";

/** Brand mark extracted from the EduEncrafters logo (graduate + pencil + swoosh). */
export function LogoMark({ className = "size-10" }: { className?: string }) {
  return (
    <span className={`relative inline-block shrink-0 ${className}`}>
      <Image
        src="/logo-mark.png"
        alt=""
        fill
        sizes="160px"
        priority
        className="object-contain dark:drop-shadow-[0_0_6px_rgba(255,255,255,0.45)]"
      />
    </span>
  );
}

export function Wordmark({ tagline = false, className = "" }: { tagline?: boolean; className?: string }) {
  return (
    <span className={`flex flex-col leading-none ${className}`}>
      <span className="font-display text-xl font-extrabold tracking-tight">
        <span className="text-brand">Edu</span>
        <span className="text-accent">Encrafters</span>
      </span>
      {tagline && (
        <span className="mt-1 text-[9.5px] font-semibold tracking-[0.12em] text-muted">
          LEARN&nbsp;|&nbsp;BUILD&nbsp;|&nbsp;GROW&nbsp;|&nbsp;TOGETHER
        </span>
      )}
    </span>
  );
}

export function Logo({ tagline = false }: { tagline?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2" aria-label="EduEncrafters home">
      <LogoMark className="size-11 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105" />
      <Wordmark tagline={tagline} />
    </Link>
  );
}
