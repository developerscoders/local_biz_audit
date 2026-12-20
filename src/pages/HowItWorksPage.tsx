import React from 'react';
import { HowItWorksSection } from '../components/HowItWorksSection.js';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Globe, Zap } from 'lucide-react';
import { Interactive3DButton } from '../components/Interactive3DButton.js';

export function HowItWorksPage() {
  const navigate = useNavigate();

  return (
    <div className="py-8 space-y-12">
      <div className="max-w-4xl mx-auto px-4 text-center space-y-4">
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          How LocalBiz Audit Works
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Transparent, secure, and respectful scanning methodology designed for accuracy without compromising network security.
        </p>
      </div>

      <HowItWorksSection />

      {/* Security Architecture Deep Dive */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="p-8 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <span>Application Security & SSRF Protection Architecture</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                1. DNS & IP Range Verification
              </h4>
              <p>
                Every target hostname is resolved using DNS before connection. All returned IPv4 and IPv6 addresses are checked with <code className="text-cyan-600 dark:text-cyan-400 font-mono">ipaddr.js</code> against RFC1918 private spaces, loopback, link-local, and cloud metadata IPs.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                2. Redirect Re-validation
              </h4>
              <p>
                Redirects are handled manually with a strict 5-hop cap. Every intermediate redirect destination must pass full URL protocol, DNS, and IP validation checks before the connection proceeds.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                3. Resource Ceiling & Timeouts
              </h4>
              <p>
                Strict 10-second request abort timers and a 5 MB payload ceiling protect against memory exhaustion, infinite redirect loops, and malicious compression payloads.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center pt-6">
        <Interactive3DButton
          variant="primary"
          onClick={() => navigate('/audit')}
        >
          Try an Audit Now
        </Interactive3DButton>
      </div>
    </div>
  );
}
