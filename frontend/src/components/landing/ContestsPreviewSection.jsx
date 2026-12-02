import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Clock, FileCode2, Award, ArrowRight } from 'lucide-react';

const SAMPLE_CONTESTS = [
  {
    title: 'backTrack Weekly Challenge',
    description: 'Curated algorithmic rounds covering arrays, hashing, and binary search.',
    category: 'Algorithmic Round',
    duration: '90 min',
    questions: '5 Questions',
    marks: '500 Marks',
    status: 'PREVIEW',
  },
  {
    title: 'Data Structures Sprint',
    description: 'Timed contest focused on stacks, queues, trees, and interval merging.',
    category: 'Core DSA',
    duration: '60 min',
    questions: '4 Questions',
    marks: '400 Marks',
    status: 'PREVIEW',
  },
  {
    title: 'Multi-Language Showdown',
    description: 'Solve problems in Java, C++, Python, or JavaScript with instant Judge0 verdicts.',
    category: 'Open Contest',
    duration: '120 min',
    questions: '6 Questions',
    marks: '600 Marks',
    status: 'PREVIEW',
  },
];

const ContestsPreviewSection = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section id="contests" className="relative py-20 lg:py-24 bg-[#040914]/70 border-y border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4"
        >
          <div className="space-y-2 max-w-2xl">
            <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-cyan-400">
              Contest Format Previews
            </span>
            <h2 className="font-['Geist',sans-serif] text-3xl sm:text-4xl font-black text-white tracking-tight">
              Every Contest Is a New Opportunity.
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Illustrative contest formats. Sign in as a participant to view live and upcoming scheduled contests.
            </p>
          </div>
          <Link
            to="/participant/dashboard"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 self-start md:self-auto shadow-[0_0_20px_rgba(6,182,212,0.25)] transition"
          >
            <span>Explore Coding Contests</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_CONTESTS.map((c, idx) => (
            <motion.article
              key={c.title}
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="rounded-2xl bg-[#071324]/85 border border-slate-800 hover:border-cyan-500/50 p-6 flex flex-col justify-between gap-5 transition-all shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-violet-950/70 border border-violet-700/50 text-violet-300 font-bold">
                    {c.category}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {c.status}
                  </span>
                </div>
                <h3 className="font-mono text-base font-bold text-white">{c.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{c.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-[11px] font-mono text-slate-300">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  {c.duration}
                </span>
                <span className="flex items-center gap-1">
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-400" />
                  {c.questions}
                </span>
                <span className="flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-emerald-400" />
                  {c.marks}
                </span>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ContestsPreviewSection;
