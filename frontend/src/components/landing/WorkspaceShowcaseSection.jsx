import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Play, CheckCircle2, Loader2, Clock, Award } from 'lucide-react';

const MOCK_QUESTIONS = [
  { id: 'q1', label: 'Q1 — Two Sum', diff: 'EASY', pts: 100, status: 'SOLVED' },
  { id: 'q2', label: 'Q2 — Valid Parentheses', diff: 'EASY', pts: 100, status: 'ATTEMPTED' },
  { id: 'q3', label: 'Q3 — Merge Intervals', diff: 'MEDIUM', pts: 150, status: 'NOT_ATTEMPTED' },
];

const WorkspaceShowcaseSection = () => {
  const prefersReduced = useReducedMotion();
  const [simState, setSimState] = useState('IDLE'); // 'IDLE' | 'RUNNING' | 'ACCEPTED'

  const handleSimulatedRun = () => {
    if (simState === 'RUNNING') return;
    setSimState('RUNNING');
    window.setTimeout(() => {
      setSimState('ACCEPTED');
    }, 850);
  };

  return (
    <section className="relative py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-cyan-400">
            Interactive Workspace Preview
          </span>
          <h2 className="font-['Geist',sans-serif] text-3xl sm:text-4xl font-black text-white tracking-tight">
            Your Coding Arena. Built for Focus.
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            A powerful coding workspace designed to keep everything you need within reach.
          </p>
        </motion.div>

        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55 }}
          className="rounded-2xl bg-[#050c17] border border-cyan-500/30 shadow-[0_24px_70px_rgba(0,0,0,0.7)] overflow-hidden"
        >
          {/* Mock Top Bar */}
          <div className="px-4 py-2.5 bg-[#071120] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 text-[10px] font-bold">
                WORKSPACE DEMO
              </span>
              <span className="text-white font-bold">backTrack Weekly Challenge</span>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="text-slate-300 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-emerald-400" />
                Solved: <strong className="text-emerald-400">1</strong>/3
              </span>
              <span className="text-slate-300">
                Score: <strong className="text-cyan-300">100</strong>
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-950/70 border border-cyan-700/60 text-cyan-300 flex items-center gap-1 font-bold">
                <Clock className="w-3 h-3" />
                01:14:22
              </span>
            </div>
          </div>

          {/* 3-Panel Mock Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            {/* Left: Question Navigator */}
            <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800 p-3.5 space-y-2 bg-[#040914]">
              <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider mb-2">
                Question Navigator
              </div>
              {MOCK_QUESTIONS.map((q, idx) => (
                <div
                  key={q.id}
                  className={`p-2.5 rounded-xl border text-xs font-mono ${
                    idx === 0
                      ? 'bg-cyan-950/50 border-cyan-500/50 text-white'
                      : 'bg-[#071324]/70 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-bold">{q.label}</span>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        q.status === 'SOLVED'
                          ? 'bg-emerald-400'
                          : q.status === 'ATTEMPTED'
                            ? 'bg-amber-400'
                            : 'bg-slate-600'
                      }`}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 flex justify-between">
                    <span>{q.diff}</span>
                    <span>{q.pts} pts</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Center: Problem Description */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-800 p-4 space-y-3 bg-[#060f1d]">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-mono font-bold text-white">Q1. Two Sum</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-700/50 text-emerald-300">
                  EASY
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Given an array of integers <code className="text-cyan-300">nums</code> and an integer{' '}
                <code className="text-cyan-300">target</code>, return indices of the two numbers such that they add up to{' '}
                <code className="text-cyan-300">target</code>.
              </p>
              <div className="bg-[#030712] border border-slate-800 rounded-xl p-3 text-[11px] font-mono space-y-1">
                <div className="text-slate-400">Sample Input:</div>
                <div className="text-slate-200">nums = [2, 7, 11, 15], target = 9</div>
                <div className="text-slate-400 pt-1">Expected Output:</div>
                <div className="text-emerald-300">[0, 1]</div>
              </div>
            </div>

            {/* Right: Monaco-Style Editor + Bottom Results */}
            <div className="lg:col-span-5 flex flex-col justify-between bg-[#030712]">
              <div className="p-4 font-mono text-xs leading-6 flex-1">
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800 text-[11px] text-slate-400">
                  <span>Python 3 · Auto-saved</span>
                  <button
                    type="button"
                    onClick={handleSimulatedRun}
                    className="px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    {simState === 'RUNNING' ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Running...</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Run Code</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-cyan-200 overflow-x-auto">
{`def twoSum(nums, target):
    lookup = {}
    for i, num in enumerate(nums):
        diff = target - num
        if diff in lookup:
            return [lookup[diff], i]
        lookup[num] = i`}
                </pre>
              </div>

              {/* Bottom Execution Results */}
              <div className="p-3.5 bg-[#060f1d] border-t border-slate-800 text-xs font-mono">
                {simState === 'IDLE' && (
                  <span className="text-slate-400">
                    Click <strong className="text-cyan-300">Run Code</strong> above to preview sample test execution.
                  </span>
                )}
                {simState === 'RUNNING' && (
                  <span className="text-cyan-300 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Status: RUNNING — Evaluating sample test cases...</span>
                  </span>
                )}
                {simState === 'ACCEPTED' && (
                  <div className="flex items-center justify-between text-emerald-300">
                    <span className="flex items-center gap-2 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ACCEPTED · Sample 1/1 Passed</span>
                    </span>
                    <span className="text-[11px] text-slate-400">11 ms · 3.5 MB</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default WorkspaceShowcaseSection;
