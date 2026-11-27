import { WaitlistProvider } from "@/context/WaitlistContext";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { LaunchBriefing } from "@/components/LaunchBriefing";
import { ProductPreview } from "@/components/ProductPreview";
import { AICompanion } from "@/components/AICompanion";
import { MapPreview } from "@/components/MapPreview";
import { WhyLoveIt } from "@/components/WhyLoveIt";
import { ComingSoon } from "@/components/ComingSoon";
import { Timeline } from "@/components/Timeline";
import { Waitlist } from "@/components/Waitlist";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { WaitlistDialog } from "@/components/WaitlistDialog";
import { useSeo } from "@/hooks/useSeo";

const SITE_URL = "https://www.vicehub.live";

export default function Landing() {
  useSeo({
    title: "ViceHub - Live GTA VI AI Companion and Leonida Map",
    description:
      "Explore Rockstar's official Leonida map, ask a spoiler-aware GTA VI AI companion, and follow verified launch coverage in ViceHub.",
    image: `${SITE_URL}/vicehub.png`,
    url: `${SITE_URL}/`,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${SITE_URL}/#organization`,
          name: "ViceHub",
          url: SITE_URL,
          logo: `${SITE_URL}/vicehub.png`,
        },
        {
          "@type": "WebSite",
          "@id": `${SITE_URL}/#website`,
          name: "ViceHub",
          url: SITE_URL,
          publisher: { "@id": `${SITE_URL}/#organization` },
        },
        {
          "@type": "SoftwareApplication",
          name: "ViceHub",
          applicationCategory: "GameApplication",
          operatingSystem: "Web",
          url: SITE_URL,
          description: "A spoiler-aware AI companion and official-map atlas for Grand Theft Auto VI.",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        },
      ],
    },
  });

  return (
    <WaitlistProvider>
      <div className="grain" />
      <Navbar />
      <main>
        <Hero />
        <LaunchBriefing />
        <ProductPreview />
        <AICompanion />
        <MapPreview />
        <WhyLoveIt />
        <ComingSoon />
        <Timeline />
        <Waitlist />
        <Faq />
      </main>
      <Footer />
      <WaitlistDialog />
    </WaitlistProvider>
  );
}
