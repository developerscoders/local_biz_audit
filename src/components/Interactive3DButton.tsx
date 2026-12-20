import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

interface Interactive3DButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  variant?: 'primary' | 'secondary' | 'accent';
  icon?: React.ReactNode;
}

export function Interactive3DButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  loading = false,
  className = '',
  variant = 'primary',
  icon,
}: Interactive3DButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);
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

  const springConfig = { damping: 20, stiffness: 200, mass: 0.5 };
  const smoothMouseX = useSpring(mouseX, springConfig);
  const smoothMouseY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothMouseY, [-0.5, 0.5], [6, -6]);
  const rotateY = useTransform(smoothMouseX, [-0.5, 0.5], [-6, 6]);

  const shineX = useTransform(smoothMouseX, [-0.5, 0.5], ['20%', '80%']);
  const shineY = useTransform(smoothMouseY, [-0.5, 0.5], ['20%', '80%']);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || loading || prefersReducedMotion || e.pointerType === 'touch') return;
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'touch') {
      setIsHovered(true);
    }
  };

  const variantStyles = {
    primary:
      'bg-cyan-500 hover:bg-cyan-400 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-cyan-400 text-slate-950 font-semibold shadow-[0_4px_16px_rgba(6,182,212,0.3)]',
    secondary:
      'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 dark:bg-[#101827] dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-700 font-medium shadow-sm',
    accent:
      'bg-violet-600 hover:bg-violet-500 text-white font-semibold shadow-[0_4px_16px_rgba(139,92,246,0.35)]',
  };

  return (
    <div style={{ perspective: 600 }} className="inline-block">
      <motion.button
        ref={buttonRef}
        type={type}
        onClick={onClick}
        disabled={disabled || loading}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        whileTap={{ scale: prefersReducedMotion ? 1 : 0.97, y: 1 }}
        className={`relative group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl transition-colors duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-cyan-500 focus-visible:outline-offset-2 select-none ${variantStyles[variant]} ${className}`}
      >
        {isHovered && !prefersReducedMotion && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none opacity-40 mix-blend-overlay"
            style={{
              background: `radial-gradient(circle at ${shineX} ${shineY}, rgba(255,255,255,0.7) 0%, transparent 60%)`,
            }}
          />
        )}

        {loading ? (
          <>
            <svg
              className="animate-spin -ml-1 mr-2 h-5 w-5 text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span>Scanning Target...</span>
          </>
        ) : (
          <>
            {icon && <span className="shrink-0">{icon}</span>}
            <span className="whitespace-nowrap">{children}</span>
          </>
        )}
      </motion.button>
    </div>
  );
}
