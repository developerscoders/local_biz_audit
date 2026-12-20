import React from 'react';
import { AuditForm } from './AuditForm.js';
import { Dashboard3DVisual } from './Dashboard3DVisual.js';
import { ShieldCheck, CheckCircle2, Zap } from 'lucide-react';

interface HeroSectionProps {
  onAuditSubmit: (params: { url: string; includePerformance: boolean; includeLinks: boolean }) => void;
  onSampleClick: () => void;
  isLoading: boolean;
}

export function HeroSection({ onAuditSubmit, onSampleClick, isLoading }: HeroSectionProps) {
  return (
    <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden bg-slate-50/70 dark:bg-transparent transition-colors">
      {/* Decorative ambient background aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-cyan-500/10 to-violet-500/10 dark:from-cyan-500/10 dark:to-violet-500/10 blur-[120px] pointer-events-none -z-10 rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-800 dark:text-cyan-400 tracking-wider">
              <span>WEBSITE INTELLIGENCE PLATFORM</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-600 dark:text-slate-400 font-semibold">FOR FREELANCERS & AGENCIES</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-5xl font-black tracking-tight text-slate-950 dark:text-white leading-[1.15] text-balance">
              Find What's Holding Your Website Back.
            </h1>

            <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-xl font-normal">
              Audit technical SEO and website performance. Turn verified findings into clear, actionable improvements and client-ready reports.
            </p>

            {/* URL Audit Form */}
            <div className="pt-2">
              <AuditForm
                onSubmit={onAuditSubmit}
                onSampleClick={onSampleClick}
                isLoading={isLoading}
              />
            </div>

            {/* Trust and Transparency signals */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-slate-700 dark:text-slate-400 font-medium">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400" />
                <span>No sign-up or credit card required</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400" />
                <span>SSRF-protected outbound crawler</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400" />
                <span>Google PageSpeed Insights integration</span>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 flex justify-center">
            <Dashboard3DVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
