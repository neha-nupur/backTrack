import React from 'react';
import { MotionConfig } from 'framer-motion';
import LandingNavbar from '../components/landing/LandingNavbar';
import LandingHero from '../components/landing/LandingHero';
import StatsStrip from '../components/landing/StatsStrip';
import FeaturesSection from '../components/landing/FeaturesSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import WorkspaceShowcaseSection from '../components/landing/WorkspaceShowcaseSection';
import ContestsPreviewSection from '../components/landing/ContestsPreviewSection';
import ResultsShowcaseSection from '../components/landing/ResultsShowcaseSection';
import AboutSection from '../components/landing/AboutSection';
import FinalCtaSection from '../components/landing/FinalCtaSection';
import LandingFooter from '../components/landing/LandingFooter';

const HeroPage = () => {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#030712] text-slate-100 font-sans overflow-x-hidden selection:bg-cyan-600 selection:text-white">
        <LandingNavbar />
        <main>
          <LandingHero />
          <StatsStrip />
          <FeaturesSection />
          <HowItWorksSection />
          <WorkspaceShowcaseSection />
          <ContestsPreviewSection />
          <ResultsShowcaseSection />
          <AboutSection />
          <FinalCtaSection />
        </main>
        <LandingFooter />
      </div>
    </MotionConfig>
  );
};

export default HeroPage;
