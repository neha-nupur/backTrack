import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Trophy,
  Code2,
  Zap,
  Timer,
  BarChart3,
  Award,
  Save,
  ShieldCheck,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Trophy,
    title: 'Competitive Coding Contests',
    description: 'Participate in scheduled programming contests and solve curated coding challenges.',
  },
  {
    icon: Code2,
    title: 'Multi-Language Code Editor',
    description: 'Write and edit code using the integrated Monaco Editor with Java, C++, Python, and JavaScript.',
  },
  {
    icon: Zap,
    title: 'Instant Code Evaluation',
    description: 'Run sample tests and submit solutions for hidden test-case evaluation through Judge0.',
  },
  {
    icon: Timer,
    title: 'Real-Time Contest Experience',
    description: 'Experience timed contests with server-synced countdown timers, question navigation, and progress tracking.',
  },
  {
    icon: BarChart3,
    title: 'Performance & Results',
    description: 'View marks, solved questions, accuracy, verdict distribution, submission history, and contest rankings.',
  },
  {
    icon: Award,
    title: 'Leaderboards',
    description: 'Compare contest performance and see how you rank against other participants.',
  },
  {
    icon: Save,
    title: 'Draft Autosave',
    description: 'Continue working without losing your saved code drafts and selected programming language.',
  },
  {
    icon: ShieldCheck,
    title: 'Contest Administration',
    description: 'Empower administrators to create contests, manage questions, configure test cases, and export reports.',
  },
];

const FeaturesSection = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section id="features" className="relative py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-cyan-400">
            Platform Capabilities
          </span>
          <h2 className="font-['Geist',sans-serif] text-3xl sm:text-4xl font-black text-white tracking-tight">
            Everything You Need to Level Up Your Coding
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            From solving your first problem to competing in coding contests, backTrack brings your programming journey together.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
                whileHover={prefersReduced ? undefined : { y: -4 }}
                className="group relative rounded-2xl bg-[#071324]/85 border border-slate-800/90 hover:border-cyan-500/55 p-6 transition-all duration-300 shadow-lg hover:shadow-[0_0_30px_rgba(6,182,212,0.14)]"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-950 to-violet-950/70 border border-cyan-500/30 flex items-center justify-center text-cyan-300 group-hover:text-cyan-200 group-hover:scale-105 transition mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-mono text-sm font-bold text-white mb-2 group-hover:text-cyan-200 transition">
                  {feature.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
