import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const FinalCtaSection = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section className="relative py-20 lg:py-28 overflow-hidden">
      <div className="absolute inset-0 tech-grid animate-grid-drift opacity-60 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[20rem] bg-gradient-to-r from-cyan-600/15 via-blue-600/15 to-violet-600/15 rounded-full blur-[100px] pointer-events-none" />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55 }}
        className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6"
      >
        <h2 className="font-['Geist',sans-serif] text-3xl sm:text-5xl font-black text-white tracking-tight">
          Your Next Coding Challenge{' '}
          <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
            Starts Here.
          </span>
        </h2>
        <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
          Step into the arena. Solve problems. Challenge yourself. Track your progress.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            to="/signup"
            className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-mono font-bold text-xs uppercase tracking-wider shadow-[0_0_28px_rgba(6,182,212,0.35)] hover:scale-[1.02] transition inline-flex items-center gap-2"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/participant/dashboard"
            className="px-7 py-3.5 rounded-xl bg-[#071324] hover:bg-[#0c1f3d] border border-cyan-500/45 text-cyan-300 hover:text-white font-mono font-bold text-xs uppercase tracking-wider hover:scale-[1.02] transition"
          >
            Explore Contests
          </Link>
        </div>
      </motion.div>
    </section>
  );
};

export default FinalCtaSection;
