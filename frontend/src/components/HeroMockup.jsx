import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { BookOpen, Bot, CheckCircle2, MapPin, Map as MapIcon, Route } from "lucide-react";

const NAV = [
  { label: "Map", icon: MapIcon },
  { label: "Companion", icon: Bot },
  { label: "Journal", icon: BookOpen },
  { label: "Roadmap", icon: Route },
];

export const HeroMockup = () => {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 120, damping: 20 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-6, 6]), { stiffness: 120, damping: 20 });

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div
      className="relative w-full"
      style={{ perspective: 1200 }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      data-testid="hero-mockup"
    >
      <motion.div
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="relative overflow-hidden rounded-lg border border-white/10 bg-vice-card/80 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl"
      >
        {/* top bar */}
        <div className="flex items-center gap-2 px-4 h-10 border-b border-white/5 bg-vice-bg2/60">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 text-xs text-tsec/60">vicehub - leonida atlas</span>
        </div>

        <div className="grid grid-cols-12 gap-px bg-white/5">
          {/* sidebar */}
          <div className="hidden sm:flex col-span-3 flex-col gap-2 bg-vice-bg2/80 p-4">
            <span className="text-[9px] uppercase tracking-[0.2em] text-tsec/40 mb-1">Launch workspace</span>
            {NAV.map((s, i) => (
              <div
                key={s.label}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                  i === 0 ? "bg-sunset/15 text-sunset" : "text-tsec/70"
                }`}
              >
                <s.icon className="h-3.5 w-3.5" strokeWidth={1.6} /> {s.label}
              </div>
            ))}
            <div className="mt-auto rounded-lg border border-white/5 p-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                GTA VI is out
              </div>
              <div className="mt-2 text-[10px] leading-4 text-tsec/50">PS5 and Xbox Series X|S</div>
            </div>
          </div>

          {/* main map */}
          <div className="col-span-12 sm:col-span-9 relative bg-vice-bg2">
            <img
              src="/leonida-map-official.webp"
              alt="Official map of Leonida"
              loading="lazy"
              className="h-48 w-full object-cover object-[center_62%] sm:h-72"
            />
            <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(10,10,10,0.15), rgba(10,10,10,0.85))" }} />

            <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
              <span className="rounded-md bg-vice-bg/70 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-tprimary">
                OFFICIAL LEONIDA MAP
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-vice-bg/70 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 backdrop-blur-md">
                <CheckCircle2 className="h-3 w-3" /> Verified source
              </span>
            </div>

            <div className="absolute top-14 left-3 flex items-center gap-2 rounded-lg bg-vice-bg/70 backdrop-blur-md border border-white/10 px-3 py-1.5">
              <MapPin className="h-3.5 w-3.5 text-coral" strokeWidth={1.6} />
              <span className="text-[11px] text-tprimary/90">12 confirmed launch locations indexed</span>
            </div>

            <motion.div
              style={{ transform: "translateZ(50px)" }}
              className="absolute bottom-3 left-3 right-3 rounded-lg border border-white/10 bg-vice-bg/90 p-3 backdrop-blur-md sm:left-auto sm:right-3 sm:w-72"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sunset/20">
                  <Bot className="h-3.5 w-3.5 text-sunset" />
                </span>
                <span className="text-[11px] uppercase tracking-widest text-tsec/60">Launch Companion</span>
              </div>
              <p className="mt-2 text-xs text-tprimary/90 leading-relaxed">
                "Ask about platforms, official regions, characters, or a spoiler-free way to begin."
              </p>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
