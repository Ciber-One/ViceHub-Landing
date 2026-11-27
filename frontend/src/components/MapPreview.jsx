import { ExternalLink, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Reveal, Overline } from "@/components/Reveal";
import { MEDIA, OFFICIAL_LINKS } from "@/data/content";

const FILTERS = ["Official places", "Cities", "Nature", "Transport", "Coast"];

export const MapPreview = () => {
  return (
    <section className="relative overflow-hidden py-24 md:py-32">
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.4]"
        style={{
          backgroundImage: `linear-gradient(90deg, #09050C 0%, rgba(9,5,12,0.62) 44%, rgba(9,5,12,0.2) 100%), linear-gradient(180deg, #09050C 0%, rgba(9,5,12,0.06) 44%, #09050C 100%), url(${MEDIA.gtaGrassriversChase})`,
          backgroundPosition: "center 45%",
          backgroundSize: "cover",
        }}
      />
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <Reveal className="text-center max-w-2xl mx-auto">
          <Overline>Interactive Map</Overline>
          <h2 className="mt-4 font-heading text-3xl md:text-4xl lg:text-5xl font-medium tracking-tight text-tprimary">
            Explore Rockstar's official Leonida map.
          </h2>
          <p className="mt-4 text-base text-tsec md:text-lg">Pan, zoom, search confirmed locations, and inspect launch-day map details in a fast full-screen workspace.</p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="relative mt-12 overflow-hidden rounded-lg border border-white/10 bg-[#0ca9c2]" data-testid="map-preview">
            <div className="flex h-[520px] w-full items-center justify-center overflow-hidden sm:h-[620px]">
              <img
                src="/leonida-map-official.webp"
                alt="Official Grand Theft Auto VI map of Leonida"
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(9,5,12,0.05),rgba(9,5,12,0.56))]" />

            {/* top controls */}
            <div className="absolute top-5 left-5 right-5 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-vice-bg/80 backdrop-blur-md px-4 py-2 text-sm font-semibold text-tprimary" data-testid="map-search">
                <MapPin className="h-4 w-4 text-sunset" />
                Official launch map
              </div>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f, i) => (
                  <span
                    key={f}
                    data-testid={`map-filter-${f.toLowerCase()}`}
                    className={`rounded-full border px-3 py-1.5 text-xs backdrop-blur-md ${
                      i === 0 ? "border-sunset/50 bg-sunset/15 text-sunset" : "border-white/10 bg-vice-bg/75 text-tsec/70"
                    }`}
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>

            <div className="absolute inset-x-5 bottom-5 flex flex-col items-start justify-between gap-4 rounded-lg border border-white/10 bg-vice-bg/85 p-5 shadow-[0_22px_60px_-32px_rgba(0,0,0,0.85)] backdrop-blur-md sm:flex-row sm:items-center">
              <div>
                <h3 className="font-heading text-xl font-medium text-tprimary md:text-2xl">Official map. ViceHub controls.</h3>
                <p className="mt-1 text-sm text-tsec/70">Sharp tile loading, place search, filters, and source notes.</p>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <Link
                  to="/map"
                  data-testid="map-preview-open-btn"
                  className="inline-flex items-center justify-center rounded-full bg-sunset px-5 py-2.5 text-sm font-semibold text-vice-bg transition-colors hover:bg-coral"
                >
                  Open Full Map
                </Link>
                <a
                  href={OFFICIAL_LINKS.media}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-tprimary transition-colors hover:border-sunset/40"
                >
                  Source <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
