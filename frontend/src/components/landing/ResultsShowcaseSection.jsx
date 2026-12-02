import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const VERDICTS = [
  { label: 'Accepted', count: 6, pct: 75, color: 'bg-emerald-500' },
  { label: 'Partial', count: 1, pct: 12.5, color: 'bg-amber-400' },
  { label: 'Wrong Answer', count: 1, pct: 12.5, color: 'bg-rose-500' },
];

const SAMPLE_LEADERBOARD = [
  { rank: '#01', name: 'A. Sharma', solved: '5/5', score: 480, time: '42m' },
  { rank: '#02', name: 'K. Nair', solved: '4/5', score: 400, time: '51m' },
  { rank: '#03', name: 'M. Joshi', solved: '4/5', score: 380, time: '58m' },
];

const ResultsShowcaseSection = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section className="relative py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-violet-400">
            Illustrative Analytics Preview
          </span>
          <h2 className="font-['Geist',sans-serif] text-3xl sm:text-4xl font-black text-white tracking-tight">
            Your Progress. Your Performance.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Metrics & Verdict Bars */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 rounded-2xl bg-[#071324]/85 border border-slate-800 p-6 space-y-6"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
              <div className="bg-[#030914] border border-slate-800 rounded-xl p-3.5">
                <div className="text-[10px] text-slate-400 uppercase">Contest Rank</div>
                <div className="text-2xl font-black text-cyan-300 mt-1">#01</div>
              </div>
              <div className="bg-[#030914] border border-slate-800 rounded-xl p-3.5">
                <div className="text-[10px] text-slate-400 uppercase">Marks</div>
                <div className="text-2xl font-black text-white mt-1">480<span className="text-xs text-slate-500">/500</span></div>
              </div>
              <div className="bg-[#030914] border border-slate-800 rounded-xl p-3.5">
                <div className="text-[10px] text-slate-400 uppercase">Solved</div>
                <div className="text-2xl font-black text-emerald-400 mt-1">5<span className="text-xs text-slate-500">/5</span></div>
              </div>
              <div className="bg-[#030914] border border-slate-800 rounded-xl p-3.5">
                <div className="text-[10px] text-slate-400 uppercase">Accuracy</div>
                <div className="text-2xl font-black text-violet-300 mt-1">75%</div>
              </div>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="text-cyan-300 font-bold uppercase text-[11px]">
                Verdict Distribution (Sample Preview)
              </div>
              {VERDICTS.map((v) => (
                <div key={v.label} className="space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>{v.label}</span>
                    <span>{v.count} submissions</span>
                  </div>
                  <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={prefersReduced ? false : { width: 0 }}
                      whileInView={{ width: `${v.pct}%` }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className={`h-full ${v.color}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right: Leaderboard Preview */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5 rounded-2xl bg-[#071324]/85 border border-slate-800 p-6 space-y-4 font-mono"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300 uppercase">Leaderboard Preview</span>
              <span className="text-[10px] text-slate-500">Illustrative Data</span>
            </div>
            <div className="space-y-2.5">
              {SAMPLE_LEADERBOARD.map((row) => (
                <div
                  key={row.rank}
                  className="flex items-center justify-between bg-[#030914] border border-slate-800 rounded-xl px-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-cyan-400 font-bold">{row.rank}</span>
                    <span className="text-white font-semibold">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-[11px]">
                    <span className="text-slate-400">{row.solved}</span>
                    <span className="text-emerald-400 font-bold">{row.score} pts</span>
                    <span className="text-slate-500">{row.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default ResultsShowcaseSection;
