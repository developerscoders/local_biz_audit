import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { ShieldCheck, Zap, CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';

export function Dashboard3DVisual() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 140 };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothMouseY, [-0.5, 0.5], [8, -8]);
  const rotateY = useTransform(smoothMouseX, [-0.5, 0.5], [-8, 8]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full max-w-[560px] mx-auto py-6"
      style={{ perspective: 1200 }}
    >
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        className="relative w-full rounded-2xl bg-white/95 dark:bg-[#0F172A]/90 backdrop-blur-md border border-slate-200 dark:border-cyan-500/20 p-5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7),0_0_40px_rgba(34,211,238,0.12)] transition-shadow duration-300"
      >
        {/* Browser Top Bar */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></div>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></div>
          </div>
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-[#1E293B]/80 px-3 py-1 rounded-md text-slate-600 dark:text-slate-400 font-mono text-[11px] border border-slate-200 dark:border-slate-700/60 max-w-[260px] truncate">
            <span className="text-cyan-600 dark:text-cyan-400">https://</span>
            <span className="text-slate-800 dark:text-slate-300">your-client-site.com</span>
          </div>
          <div className="text-[10px] text-cyan-700 dark:text-cyan-400 font-medium px-2 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/40">
            AUDIT ACTIVE
          </div>
        </div>

        {/* Dashboard Grid Header */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#131E32] border border-slate-200 dark:border-slate-800/80">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">Health Score</div>
            <div className="text-2xl font-bold font-mono text-cyan-600 dark:text-cyan-400 tabular-nums">
              91<span className="text-xs text-slate-400 font-normal">/100</span>
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Excellent
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#131E32] border border-slate-200 dark:border-slate-800/80">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">Response Time</div>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
              240<span className="text-xs text-slate-400 font-normal">ms</span>
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <Zap className="w-3 h-3" /> Edge CDN
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#131E32] border border-slate-200 dark:border-slate-800/80">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">Checks Passed</div>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
              18<span className="text-xs text-slate-400 font-normal">/20</span>
            </div>
            <div className="text-[10px] text-cyan-600 dark:text-cyan-400 mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> 2 Warnings
            </div>
          </div>
        </div>

        {/* Sample Audit Diagnostic Rows */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800/60">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <span className="text-slate-800 dark:text-slate-300 font-medium">Meta Description & Title</span>
            </div>
            <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">54 chars · Optimal</span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800/60">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0" />
              <span className="text-slate-800 dark:text-slate-300 font-medium">Robots.txt & Sitemap Index</span>
            </div>
            <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">24 URLs declared</span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-[#111A2C] border border-slate-200 dark:border-slate-800/60">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              <span className="text-slate-800 dark:text-slate-300 font-medium">Image Alt Text Attributes</span>
            </div>
            <span className="text-amber-600 dark:text-amber-400 font-mono text-[11px]">3 tags missing</span>
          </div>
        </div>

        {/* Floating 3D Card 1 */}
        <motion.div
          animate={
            prefersReducedMotion
              ? {}
              : {
                  y: [-3, 3, -3],
                }
          }
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-4 -right-4 bg-white/95 dark:bg-gradient-to-br dark:from-cyan-950/90 dark:to-slate-900/90 border border-slate-200 dark:border-cyan-400/40 p-3 rounded-xl shadow-lg backdrop-blur-md hidden sm:block"
          style={{ transform: 'translateZ(30px)' }}
        >
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-100 dark:bg-cyan-500/20 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Lighthouse Mobile</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white font-mono">94 / 100</div>
            </div>
          </div>
        </motion.div>

        {/* Floating 3D Card 2 */}
        <motion.div
          animate={
            prefersReducedMotion
              ? {}
              : {
                  y: [3, -3, 3],
                }
          }
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="absolute -bottom-4 -left-4 bg-white/95 dark:bg-gradient-to-br dark:from-violet-950/90 dark:to-slate-900/90 border border-slate-200 dark:border-violet-400/40 p-3 rounded-xl shadow-lg backdrop-blur-md hidden sm:block"
          style={{ transform: 'translateZ(35px)' }}
        >
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-500/20 flex items-center justify-center text-violet-600 dark:text-violet-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Outreach Email</div>
              <div className="text-sm font-bold text-violet-700 dark:text-violet-200">1-Click Client Pitch</div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
