import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HeroSection } from '../components/HeroSection.js';
import { FeaturesSection } from '../components/FeaturesSection.js';
import { HowItWorksSection } from '../components/HowItWorksSection.js';
import { PricingSection } from '../components/PricingSection.js';
import { FaqSection } from '../components/FaqSection.js';

interface HomePageProps {
  onAuditSubmit: (params: { url: string; includePerformance: boolean; includeLinks: boolean }) => void;
  onSelectPlan: (plan: string) => void;
  isLoading: boolean;
}

export function HomePage({ onAuditSubmit, onSelectPlan, isLoading }: HomePageProps) {
  const navigate = useNavigate();

  const handleHeroSubmit = (params: { url: string; includePerformance: boolean; includeLinks: boolean }) => {
    onAuditSubmit(params);
    navigate('/audit');
  };

  const handleSampleClick = () => {
    navigate('/sample');
  };

  return (
    <div>
      <HeroSection
        onAuditSubmit={handleHeroSubmit}
        onSampleClick={handleSampleClick}
        isLoading={isLoading}
      />
      <FeaturesSection />
      <HowItWorksSection />
      <PricingSection
        onSelectPlan={onSelectPlan}
        onAuditFree={() => navigate('/audit')}
      />
      <FaqSection />
    </div>
  );
}
