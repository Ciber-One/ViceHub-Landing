import { ExternalLink, Gamepad2, Music2, ShieldCheck } from "lucide-react";
import { Reveal, Overline } from "@/components/Reveal";
import { LAUNCH_FACTS, MEDIA, OFFICIAL_LINKS, OFFICIAL_REGIONS } from "@/data/content";

const sourceLinks = [
  { label: "Launch announcement", href: OFFICIAL_LINKS.launch },
  { label: "Official media", href: OFFICIAL_LINKS.media },
  { label: "Only in Leonida", href: OFFICIAL_LINKS.leonida },
];

export const LaunchBriefing = () => (
  <section id="launch-briefing" className="relative overflow-hidden border-y border-white/5 bg-vice-bg2/55 py-20 md:py-28">
    <div
      className="pointer-events-none absolute inset-0 -z-10 opacity-[0.28]"
      style={{
        backgroundImage: `linear-gradient(90deg, #09050C 0%, rgba(9,5,12,0.76) 52%, rgba(9,5,12,0.5) 100%), url(${MEDIA.gtaViceCityNeon})`,
        backgroundPosition: "center 46%",
        backgroundSize: "cover",
      }}
    />

    <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
      <Reveal className="grid gap-8 lg:grid-cols-[1fr_0.72fr] lg:items-end">
        <div className="max-w-3xl">
          <Overline>Launch Briefing - November 19, 2026</Overline>
          <h2 className="mt-4 font-heading text-3xl font-medium tracking-tight text-tprimary md:text-5xl">
            GTA VI is out. ViceHub is now a live companion.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-8 text-tsec md:text-lg">
            Rockstar has launched GTA VI worldwide on PlayStation 5 and Xbox Series X|S. This page now tracks
            confirmed launch information, official media, and clearly labeled ViceHub tools without mixing rumors
            into the facts.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          {sourceLinks.map((source) => (
            <a
              key={source.label}
              href={source.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-vice-bg/70 px-4 py-2 text-sm font-semibold text-tprimary transition-colors hover:border-sunset/45 hover:text-sunset"
            >
              {source.label}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.08}>
        <div className="mt-12 grid border-y border-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {LAUNCH_FACTS.map((fact, index) => (
            <div
              key={fact.label}
              className={`px-1 py-6 sm:px-5 ${index % 2 ? "sm:border-l sm:border-white/10" : ""} ${index % 3 ? "lg:border-l lg:border-white/10" : "lg:border-l-0"}`}
            >
              <p className="font-heading text-2xl font-semibold text-tprimary">{fact.value}</p>
              <p className="mt-1 text-sm font-semibold text-sunset">{fact.label}</p>
              <p className="mt-1 text-xs text-tsec/60">{fact.detail}</p>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.14} className="mt-10 grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-ocean" />
            <div>
              <p className="font-semibold text-tprimary">Official-first coverage</p>
              <p className="mt-1 text-sm leading-6 text-tsec/70">Rockstar facts are sourced. Player discoveries are labeled separately.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Gamepad2 className="mt-0.5 h-5 w-5 shrink-0 text-sunset" />
            <div>
              <p className="font-semibold text-tprimary">Spoiler-aware by default</p>
              <p className="mt-1 text-sm leading-6 text-tsec/70">The companion avoids story spoilers unless you explicitly request them.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Music2 className="mt-0.5 h-5 w-5 shrink-0 text-vicepink" />
            <div>
              <p className="font-semibold text-tprimary">Launch culture included</p>
              <p className="mt-1 text-sm leading-6 text-tsec/70">Official radio previews, soundtrack coverage, and launch media belong in the journey too.</p>
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tsec/50">Confirmed showcase regions</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {OFFICIAL_REGIONS.map((region) => (
              <span key={region} className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-2 text-sm text-tsec">
                {region}
              </span>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  </section>
);
