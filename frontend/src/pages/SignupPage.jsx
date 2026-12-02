import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import apiClient from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import CyberBackground from '../components/CyberBackground';
import logo from '../assets/logo.png';

const SignupPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { login, isParticipantAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && isParticipantAuthenticated) {
      navigate('/participant/dashboard', { replace: true });
    }
  }, [authLoading, isParticipantAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedName || !trimmedEmail || !trimmedPassword) {
      setError('Please fill in your full name, college email, and password.');
      return;
    }

    if (trimmedName.length < 2) {
      setError('Name must be at least 2 characters long.');
      return;
    }

    if (trimmedPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('/auth/signup', {
        name: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword,
      });

      if (response && response.success && response.data) {
        login(response.data.user, response.data.token);
        navigate('/participant/dashboard', { replace: true });
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.message || 'Unable to register. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen cinematic-bg text-slate-100 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-cyan-600 selection:text-white">
      <CyberBackground />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center">
        <div className="text-center mb-6 space-y-1.5 flex flex-col items-center">
          <div className="w-20 h-20 rounded-2xl bg-[#071120] border border-cyan-500/25 flex items-center justify-center shadow-[0_0_20px_rgba(14,165,233,0.15)] mb-1.5 relative group overflow-hidden">
            <img src={logo} alt="Cout Masters Coding Club Logo" className="w-full h-full object-contain" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-['Geist',sans-serif] glowing-text">
            ꓭAƆʞTЯAƆK
          </h1>
          <p className="text-[11px] text-cyan-400/70 font-mono tracking-widest uppercase flex items-center justify-center gap-2">
            <span>Trace</span>
            <span className="text-slate-600">•</span>
            <span>Reverse</span>
            <span className="text-slate-600">•</span>
            <span>Conquer</span>
          </p>
        </div>

        <div className="w-full relative group">
          <div className="absolute -inset-[2px] rounded-2xl overflow-hidden pointer-events-none opacity-60">
            <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-line-h"></div>
            <div className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-blue-500 to-transparent animate-line-h" style={{ animationDelay: '2s' }}></div>
            <div className="absolute top-0 bottom-0 left-0 w-[1.5px] bg-gradient-to-b from-transparent via-cyan-400 to-transparent animate-line-v" style={{ animationDelay: '1s' }}></div>
            <div className="absolute top-0 bottom-0 right-0 w-[1.5px] bg-gradient-to-b from-transparent via-blue-500 to-transparent animate-line-v" style={{ animationDelay: '3s' }}></div>
          </div>

          <div className="w-full cyber-card rounded-2xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
            <div className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-cyan-400/40 pointer-events-none"></div>
            <div className="absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-cyan-400/40 pointer-events-none"></div>
            <div className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-cyan-400/40 pointer-events-none"></div>
            <div className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-cyan-400/40 pointer-events-none"></div>

            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5 mb-5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400/80 animate-pulse"></span>
                <span className="text-xs font-mono font-semibold tracking-wider text-cyan-300/90 uppercase">
                  Participant Registration
                </span>
              </div>
            </div>

            {error && (
              <div className="p-3 mb-4 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-mono flex items-start gap-2 animate-fadeUp">
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 flex items-center justify-between">
                  <span className="text-cyan-400/90">Full Name</span>
                  <span className="text-[10px] text-slate-500">Required</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  disabled={loading}
                  autoComplete="name"
                  className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 font-mono transition-colors disabled:opacity-50"
                  style={{ backgroundColor: '#050b16', color: '#e2e8f0' }}
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-300 mb-1.5 flex items-center justify-between">
                  <span className="text-cyan-400/90">College Email Address</span>
                  <span className="text-[10px] text-slate-500">Required</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your institute email id"
                  required
                  disabled={loading}
                  autoComplete="email"
                  className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 font-mono transition-colors disabled:opacity-50"
                  style={{ backgroundColor: '#050b16', color: '#e2e8f0' }}
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1.5 flex items-center justify-between">
                  <span className="text-cyan-400/90">Password</span>
                  <span className="text-[10px] text-slate-500">Min 8 chars</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    required
                    minLength={8}
                    disabled={loading}
                    autoComplete="new-password"
                    className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none rounded-xl px-4 py-2.5 pr-12 text-sm text-slate-200 placeholder-slate-600 font-mono transition-colors disabled:opacity-50"
                    style={{ backgroundColor: '#050b16', color: '#e2e8f0' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    disabled={loading}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-cyan-300 transition disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      {showPassword ? (
                        <>
                          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="2.5" />
                        </>
                      ) : (
                        <>
                          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
                          <path d="m4 4 16 16" />
                        </>
                      )}
                    </svg>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-6 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white font-mono font-bold text-xs tracking-wider uppercase transition-all duration-300 cyber-button-glow hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5 text-cyan-200 fill-current" viewBox="0 0 24 24">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>REGISTER FOR EVENT</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 pt-3.5 border-t border-slate-800/80 flex flex-col gap-2 text-center">
              <Link
                to="/login"
                className="text-xs font-mono text-slate-400 hover:text-cyan-300 transition flex items-center justify-center gap-1.5 group"
              >
                <span className="text-cyan-500 group-hover:-translate-x-1 transition-transform">←</span>
                <span>Already registered? Participant Login</span>
              </Link>
              <Link
                to="/admin/login"
                className="text-[11px] font-mono text-slate-500 hover:text-cyan-300 transition"
              >
                Administrator Portal →
              </Link>
              <Link
                to="/"
                className="text-[11px] font-mono text-slate-500 hover:text-cyan-300 transition flex items-center justify-center gap-1.5 pt-1"
              >
                <Home className="w-3 h-3" />
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        </div>

        <p className="text-[10px] font-mono text-slate-600 text-center mt-5">
          Developed by Cout Masters Coding Club &copy; 2026. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default SignupPage;
