import type { Project } from "@/data/profile";
import type { Dict } from "@/i18n";

function Shot({ src, alt, ratio, cover }: { src?: string; alt: string; ratio: string; cover: React.ReactNode }) {
  return (
    <div className={`relative overflow-hidden ${ratio} bg-chart`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export, relative path
        <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-top" />
      ) : (
        cover
      )}
    </div>
  );
}

/**
 * Desktop + mobile preview frames, unrounded except for a 3px / 6px radius.
 * Without screenshots, the frames carry a typographic cover over the bathymetric chart,
 * never an "empty" label.
 */
export function Showcase({ p, t, compact = false }: { p: Project; t: Dict; compact?: boolean }) {
  const cover = (size: "lg" | "sm") => (
    <div className="absolute inset-0 grid place-items-center text-ink" dir="ltr">
      <svg aria-hidden className="absolute inset-0 size-full text-navy/25">
        <use href="#chart-contours" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
      </svg>
      <div className="relative px-2 text-center">
        <p className={`font-display ${size === "lg" ? (compact ? "text-2xl" : "text-[clamp(1.6rem,3vw,2.6rem)]") : "text-[13px] leading-tight"}`}>{p.client}</p>
        {size === "lg" && <p className="mt-1 font-mono text-[10px] text-ink-muted">{p.urlDisplay}</p>}
      </div>
    </div>
  );
  return (
    <div className={`relative pb-10 ${compact ? "pe-6" : "pe-6 @3xl:pe-10"}`}>
      <div className="overflow-hidden rounded-[3px] border border-rule bg-paper">
        <div className="flex items-center gap-1.5 border-b border-rule px-3 py-2" dir="ltr">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-[7px] rounded-full border border-ink/25" />
          ))}
          <span className="ms-3 truncate font-mono text-[10px] text-ink-muted">{p.urlDisplay}</span>
        </div>
        <Shot src={p.shots?.desktop} alt={`${p.client} · ${t.case.desktop}`} ratio="aspect-[16/10]" cover={cover("lg")} />
      </div>
      <div className="absolute bottom-0 end-0 w-[24%] min-w-[84px] overflow-hidden rounded-[6px] border border-rule bg-paper p-1">
        <div className="overflow-hidden rounded-[3px]">
          <Shot src={p.shots?.mobile} alt={`${p.client} · ${t.case.mobile}`} ratio="aspect-[9/19.5]" cover={cover("sm")} />
        </div>
      </div>
    </div>
  );
}
