import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Play, Trophy, Sparkles, Terminal } from 'lucide-react';

const CODE_LINES = [
  'def twoSum(nums, target):',
  '    seen = {}',
  '    for i, x in enumerate(nums):',
  '        if target - x in seen:',
  '            return [seen[target - x], i]',
  '        seen[x] = i',
];

const LandingHero = () => {
  const prefersReduced = useReducedMotion();
  const [visibleLines, setVisibleLines] = useState(prefersReduced ? CODE_LINES.length : 1);

  useEffect(() => {
    if (prefersReduced) {
      setVisibleLines(CODE_LINES.length);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setVisibleLines((prev) => (prev >= CODE_LINES.length ? 1 : prev + 1));
    }, 900);
    return () => window.clearInterval(timer);
  }, [prefersReduced]);

  return (
    <section
      id="home"
      className="relative pt-14 pb-20 lg:pt-24 lg:pb-28 overflow-hidden"
    >
      {/* Subtle animated grid & ambient radial glows */}
      <div className="absolute inset-0 tech-grid animate-grid-drift opacity-70 pointer-events-none" />
      <div className="absolute -top-24 left-1/4 w-[28rem] h-[28rem] bg-cyan-600/10 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/6 w-[26rem] h-[26rem] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
        {/* Left Column: Copy & CTAs */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="lg:col-span-6 space-y-6 text-center lg:text-left"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#071324]/90 border border-cyan-500/30 text-[11px] font-mono font-semibold tracking-widest text-cyan-300 uppercase shadow-[0_0_20px_rgba(6,182,212,0.12)]">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>The Next Generation of Coding Competitions</span>
          </div>

          <h1 className="font-['Geist',sans-serif] text-4xl sm:text-6xl lg:text-[4rem] font-black tracking-tight text-white leading-[1.06]">
            Think.{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
              Code.
            </span>{' '}
            Compete.
          </h1>

          <p className="text-sm sm:text-base text-slate-300/90 max-w-xl mx-auto lg:mx-0 leading-relaxed">
            Your space to{' '}
            <span className="text-cyan-300 font-medium">sharpen problem-solving skills</span>,
            challenge yourself with coding problems, compete in{' '}
            <span className="text-violet-300 font-medium">timed programming contests</span>,
            and track your progress.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
            <Link
              to="/participant/dashboard"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white font-mono font-bold text-xs tracking-wider uppercase shadow-[0_0_25px_rgba(6,182,212,0.35)] hover:scale-[1.02] active:scale-[0.98] transition flex items-center gap-2"
            >
              <span>Explore Contests</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/signup"
              className="px-6 py-3 rounded-xl bg-[#071324] hover:bg-[#0c1f3d] border border-cyan-500/45 text-cyan-300 hover:text-white font-mono font-bold text-xs tracking-wider uppercase hover:scale-[1.02] active:scale-[0.98] transition"
            >
              Get Started
            </Link>

            <a
              href="#features"
              className="px-5 py-3 rounded-xl text-slate-300 hover:text-cyan-300 font-mono font-semibold text-xs tracking-wider uppercase transition"
            >
              Learn More ↓
            </a>
          </div>
        </motion.div>

        {/* Right Column: Animated Coding Environment Centerpiece */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.12 }}
          className="lg:col-span-6 relative"
        >
          <div className="relative mx-auto max-w-xl">
            {/* Floating Status Badges */}
            <motion.div
              animate={prefersReduced ? undefined : { y: [-4, 4, -4] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[10px] font-mono font-bold shadow-lg absolute -top-4 left-6 z-20"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>LIVE CONTEST</span>
            </motion.div>

            <motion.div
              animate={prefersReduced ? undefined : { y: [4, -4, 4] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/90 border border-cyan-500/50 text-cyan-300 text-[10px] font-mono font-bold shadow-lg absolute -top-3 right-6 z-20"
            >
              <Trophy className="w-3 h-3 text-amber-400" />
              <span>RANK #01</span>
            </motion.div>

            {/* Problem + Code Editor Main Card */}
            <div className="rounded-2xl bg-[#071120]/95 border border-cyan-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.65),0_0_40px_rgba(14,165,233,0.12)] overflow-hidden backdrop-blur-xl">
              {/* Window Top Bar */}
              <div className="px-4 py-2.5 bg-[#050c17] border-b border-slate-800/90 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-2 text-[11px] font-mono text-slate-400">
                    Q1 — Two Sum • Python 3
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/50 text-emerald-300">
                  EASY • 100 PTS
                </span>
              </div>

              {/* Code Typing Area */}
              <div className="p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-6 bg-[#040914] border-b border-slate-800/80 min-h-[175px]">
                {CODE_LINES.slice(0, visibleLines).map((line, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="text-slate-600 select-none w-4 text-right">{idx + 1}</span>
                    <code className="text-cyan-200 whitespace-pre">{line}</code>
                  </div>
                ))}
                {!prefersReduced && (
                  <span className="inline-block w-2 h-4 bg-cyan-400 ml-7 animate-pulse align-middle" />
                )}
              </div>

              {/* Execution Terminal & Verdict */}
              <div className="p-4 bg-[#060f1d] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-mono font-bold text-emerald-300 flex items-center gap-2">
                      <span>SUBMISSION ACCEPTED</span>
                      <span className="text-[10px] text-slate-400 font-normal">12 ms • 3.4 MB</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Terminal className="w-3 h-3 text-cyan-400" />
                      <span>Hidden Cases Passed: 5 / 5 • +100 pts</span>
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#091a32] border border-cyan-500/40 text-cyan-300 text-[11px] font-mono font-bold self-start sm:self-auto">
                  <Play className="w-3 h-3 fill-current" />
                  <span>Judge0 Ready</span>
                </span>
              </div>
            </div>

            {/* Floating Mini Leaderboard Card */}
            <motion.div
              animate={prefersReduced ? undefined : { y: [3, -3, 3] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              className="mt-4 sm:mt-0 sm:absolute sm:-bottom-8 sm:-right-4 w-full sm:w-64 rounded-xl bg-[#071324]/95 border border-violet-500/35 p-3.5 shadow-[0_12px_35px_rgba(0,0,0,0.65)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-violet-300 uppercase font-bold mb-2">
                <span>Live Standings</span>
                <span>Score</span>
              </div>
              <div className="space-y-1.5 text-[11px] font-mono">
                <div className="flex justify-between text-cyan-200 font-bold">
                  <span>#01 A. Sharma</span>
                  <span className="text-emerald-400">200</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>#02 R. Patel</span>
                  <span className="text-cyan-300">180</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>#03 N. Verma</span>
                  <span>150</span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default LandingHero;
