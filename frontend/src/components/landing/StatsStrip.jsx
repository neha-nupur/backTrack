import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

const CountUpNumber = ({ target }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const prefersReduced = useReducedMotion();
  const [val, setVal] = useState(prefersReduced ? target : 0);

  useEffect(() => {
    if (!inView || prefersReduced) {
      setVal(target);
      return undefined;
    }
    let frame = 0;
    const totalFrames = 24;
    const id = window.setInterval(() => {
      frame += 1;
      setVal(Math.round((frame / totalFrames) * target));
      if (frame >= totalFrames) window.clearInterval(id);
    }, 25);
    return () => window.clearInterval(id);
  }, [inView, target, prefersReduced]);

  return <span ref={ref}>{val}</span>;
};

const CAPABILITIES = [
  {
    value: <CountUpNumber target={4} />,
    label: 'Supported Languages',
    detail: 'Java · C++ · Python · JavaScript',
  },
  {
    value: '3-Panel',
    label: 'Coding Workspace',
    detail: 'Navigator · Problem · Monaco IDE',
  },
  {
    value: 'Judge0',
    label: 'Instant Code Evaluation',
    detail: 'Sample runs & hidden test judging',
  },
  {
    value: 'Live',
    label: 'Contest Experience',
    detail: 'Server-synced timer & leaderboards',
  },
];

const StatsStrip = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section aria-label="Platform Capabilities" className="relative z-10 py-8 border-y border-slate-800/80 bg-[#050b16]/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
        {CAPABILITIES.map((item, idx) => (
          <motion.div
            key={item.label}
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.07 }}
            className="text-center lg:text-left space-y-1"
          >
            <div className="font-['Geist',sans-serif] text-2xl sm:text-3xl font-black bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
              {item.value}
            </div>
            <div className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
              {item.label}
            </div>
            <div className="text-[11px] text-slate-400">{item.detail}</div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default StatsStrip;
