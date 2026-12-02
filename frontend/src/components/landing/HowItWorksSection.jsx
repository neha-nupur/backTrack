import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Compass, UserPlus, Code, Send, LineChart } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: 'Discover',
    description: 'Explore available coding contests and programming challenges.',
    icon: Compass,
  },
  {
    num: '02',
    title: 'Register',
    description: 'Join a contest and enter the coding workspace.',
    icon: UserPlus,
  },
  {
    num: '03',
    title: 'Solve',
    description: 'Read problems, write code, select your language, and run sample tests.',
    icon: Code,
  },
  {
    num: '04',
    title: 'Submit',
    description: 'Submit your solution for automated hidden-test evaluation.',
    icon: Send,
  },
  {
    num: '05',
    title: 'Track',
    description: 'Review your results, scores, submission history, and leaderboard position.',
    icon: LineChart,
  },
];

const HowItWorksSection = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section id="how-it-works" className="relative py-20 lg:py-24 bg-[#040914]/70 border-y border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-violet-400">
            Workflow
          </span>
          <h2 className="font-['Geist',sans-serif] text-3xl sm:text-4xl font-black text-white tracking-tight">
            From Problem to Performance
          </h2>
        </motion.div>

        <div className="relative">
          {/* Desktop Horizontal Animated Line */}
          <motion.div
            initial={prefersReduced ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            style={{ originX: 0 }}
            className="hidden lg:block absolute top-8 left-[10%] right-[10%] h-[2px] bg-gradient-to-r from-cyan-500/70 via-blue-500/70 to-violet-500/70"
          />

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-4 relative">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="flex lg:flex-col items-start lg:items-center lg:text-center gap-4 lg:gap-3"
                >
                  <div className="relative z-10 w-16 h-16 rounded-2xl bg-[#071324] border border-cyan-500/45 flex items-center justify-center text-cyan-300 shadow-[0_0_24px_rgba(6,182,212,0.16)] shrink-0">
                    <Icon className="w-6 h-6" />
                    <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-md bg-cyan-500 text-[#030712] text-[10px] font-mono font-black">
                      {step.num}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-mono text-sm font-bold text-white">{step.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
