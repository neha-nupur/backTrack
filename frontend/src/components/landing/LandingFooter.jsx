import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../../assets/logo.png';

const LandingFooter = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-[#02050d] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#071120] border border-cyan-500/35 flex items-center justify-center overflow-hidden">
              <img src={logo} alt="backTrack Logo" className="w-full h-full object-contain" />
            </div>
            <span className="font-['Geist',sans-serif] text-base font-extrabold text-white">
              back<span className="text-cyan-400">Track</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
            Competitive programming and coding contest platform built for focused problem-solving,
            automated evaluation, and performance tracking.
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
            Quick Links
          </h3>
          <ul className="space-y-1.5 text-xs font-mono text-slate-400">
            <li><a href="#home" className="hover:text-cyan-300 transition">Home</a></li>
            <li><a href="#features" className="hover:text-cyan-300 transition">Features</a></li>
            <li><a href="#how-it-works" className="hover:text-cyan-300 transition">How It Works</a></li>
            <li><a href="#contests" className="hover:text-cyan-300 transition">Contests</a></li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
            Account
          </h3>
          <ul className="space-y-1.5 text-xs font-mono text-slate-400">
            <li><Link to="/login" className="hover:text-cyan-300 transition">Login</Link></li>
            <li><Link to="/signup" className="hover:text-cyan-300 transition">Sign Up</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
        <span>&copy; 2026 backTrack. All rights reserved.</span>
        <span>Cout Masters Coding Club</span>
      </div>
    </footer>
  );
};

export default LandingFooter;
