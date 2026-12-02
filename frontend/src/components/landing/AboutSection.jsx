import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const AboutSection = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section id="about" className="relative py-20 lg:py-24 bg-[#040914]/70 border-t border-slate-800/70">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="space-y-4"
        >
          <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-cyan-400">
            About backTrack
          </span>
          <h2 className="font-['Geist',sans-serif] text-3xl sm:text-4xl font-black text-white tracking-tight">
            Built for Developers Who Love to Solve Problems.
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            backTrack is a competitive programming platform designed to bring coding challenges,
            programming contests, automated code evaluation, and performance tracking together in one place.
          </p>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Whether you&apos;re practicing problem-solving or participating in timed coding competitions,
            backTrack gives you the tools to challenge yourself and improve.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default AboutSection;
