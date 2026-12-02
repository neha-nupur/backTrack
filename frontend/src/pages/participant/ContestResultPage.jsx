import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AlertTriangle, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getContestResult } from '../../services/participantContestService';
import CyberBackground from '../../components/CyberBackground';

const formatDuration = (seconds) => {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
};

const ContestResultPage = () => {
  const { contestId } = useParams();
  const navigate = useNavigate();
  const { participantUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  useEffect(() => {
    setLoading(true);
    getContestResult(contestId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message || 'Unable to load contest result.'))
      .finally(() => setLoading(false));
  }, [contestId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030712] text-cyan-300 flex items-center justify-center font-mono text-sm">
        Generating contest result report...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#030712] text-slate-200 flex flex-col items-center justify-center p-6 font-mono space-y-4">
        <div className="p-6 bg-rose-950/50 border border-rose-500/40 rounded-2xl max-w-md text-center space-y-3">
          <div className="text-rose-300 text-sm font-bold flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error || 'Result unavailable'}</span>
          </div>
          <button
            onClick={() => navigate('/participant/dashboard')}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-white cursor-pointer"
          >
            ← Back to Participant Dashboard
          </button>
        </div>
      </div>
    );
  }

  const { contest, summary, verdictDistribution, questionBreakdown, submissionHistory, leaderboard } = data;
  const totalSubs = Math.max(1, summary.totalSubmissions);

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 relative overflow-x-hidden font-sans">
      <CyberBackground />

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#071324]/85 border border-slate-800 rounded-2xl p-6">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <button
                onClick={() => navigate('/participant/dashboard')}
                className="text-xs font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                ← Back to Participant Dashboard
              </button>
              <Link
                to="/"
                className="text-xs font-mono text-slate-400 hover:text-cyan-300 flex items-center gap-1 transition"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </Link>
            </div>
            <h1 className="text-2xl font-bold text-white font-mono">{contest.title} — Result Report</h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Participant: <strong className="text-slate-200">{participantUser?.name}</strong> • Status:{' '}
              <strong className="text-emerald-400">{summary.finalStatus}</strong> • Time Spent:{' '}
              <strong className="text-cyan-300">{formatDuration(summary.timeSpentSeconds)}</strong>
            </p>
          </div>
          <div className="text-right font-mono">
            <div className="text-xs text-slate-400 uppercase">Leaderboard Rank</div>
            <div className="text-3xl font-black text-cyan-300">
              {summary.rank ? `#${summary.rank}` : '-'}
              <span className="text-xs text-slate-500 font-normal"> / {summary.totalRankedParticipants}</span>
            </div>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 font-mono">
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] text-slate-400 uppercase">Marks Obtained</div>
            <div className="text-2xl font-bold text-cyan-300 mt-1">
              {summary.marksObtained} <span className="text-xs text-slate-500">/ {summary.totalMarks}</span>
            </div>
          </div>
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] text-slate-400 uppercase">Solved</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {summary.questionsSolved} <span className="text-xs text-slate-500">/ {summary.totalQuestions}</span>
            </div>
          </div>
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] text-slate-400 uppercase">Attempted</div>
            <div className="text-2xl font-bold text-amber-300 mt-1">{summary.questionsAttempted}</div>
          </div>
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] text-slate-400 uppercase">Unanswered</div>
            <div className="text-2xl font-bold text-slate-300 mt-1">{summary.questionsUnanswered}</div>
          </div>
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-4">
            <div className="text-[10px] text-slate-400 uppercase">Accuracy</div>
            <div className="text-2xl font-bold text-white mt-1">{summary.accuracy}%</div>
          </div>
        </div>

        {/* Verdict Distribution */}
        <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-xs font-mono font-bold text-cyan-300 uppercase">
            Verdict Distribution ({summary.totalSubmissions} Total Submissions)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-mono text-xs">
            {[
              { key: 'ACCEPTED', label: 'Accepted', color: 'bg-emerald-500' },
              { key: 'PARTIAL', label: 'Partial', color: 'bg-amber-400' },
              { key: 'WRONG_ANSWER', label: 'Wrong Answer', color: 'bg-rose-500' },
              { key: 'COMPILATION_ERROR', label: 'Compilation Error', color: 'bg-orange-400' },
              { key: 'RUNTIME_ERROR', label: 'Runtime Error', color: 'bg-red-500' },
              { key: 'TIME_LIMIT_EXCEEDED', label: 'Time Limit Exceeded', color: 'bg-yellow-500' },
            ].map((item) => {
              const count = verdictDistribution?.[item.key] || 0;
              const pct = Math.round((count / totalSubs) * 100);
              return (
                <div key={item.key} className="bg-[#030914] border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="text-white font-bold">{count}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full ${item.color}`} style={{ width: `${summary.totalSubmissions ? pct : 0}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Question Breakdown */}
        <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="text-xs font-mono font-bold text-cyan-300 uppercase">Question Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Question</th>
                  <th className="py-2 pr-4">Difficulty</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Score</th>
                  <th className="py-2">Submissions</th>
                </tr>
              </thead>
              <tbody>
                {questionBreakdown.map((q) => (
                  <tr key={q.id} className="border-b border-slate-800/60 text-slate-200">
                    <td className="py-2.5 pr-4">Q{q.order}. {q.title}</td>
                    <td className="py-2.5 pr-4">{q.difficulty}</td>
                    <td className="py-2.5 pr-4">{q.status}</td>
                    <td className="py-2.5 pr-4 text-cyan-300">{q.bestScore} / {q.maxPoints}</td>
                    <td className="py-2.5">{q.submissionCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Leaderboard & Submission History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="text-xs font-mono font-bold text-cyan-300 uppercase">Contest Leaderboard</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Participant</th>
                    <th className="py-2 pr-3">Solved</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-b border-slate-800/60 ${
                        row.isCurrentUser ? 'bg-cyan-950/30 text-cyan-200 font-bold' : 'text-slate-200'
                      }`}
                    >
                      <td className="py-2 pr-3">#{row.rank}</td>
                      <td className="py-2 pr-3">
                        {row.participantName} {row.isCurrentUser ? '(You)' : ''}
                      </td>
                      <td className="py-2 pr-3">{row.solvedCount}</td>
                      <td className="py-2 pr-3 text-emerald-400">{row.totalScore}</td>
                      <td className="py-2">{row.timeSpentSeconds}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="text-xs font-mono font-bold text-cyan-300 uppercase">Submission History</h2>
            {submissionHistory.length === 0 ? (
              <p className="text-xs font-mono text-slate-400">No submissions recorded.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {submissionHistory.map((s) => (
                  <div key={s.id} className="bg-[#030914] border border-slate-800 rounded-xl p-3 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-white font-bold">
                        Q{s.questionOrder}. {s.questionTitle}
                      </span>
                      <span className="text-cyan-300">{s.verdict}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 flex gap-3">
                      <span className="uppercase">{s.language}</span>
                      <span>{s.passedCount}/{s.totalCount} cases</span>
                      <span>Score: {s.score}</span>
                      <span>{s.executionTimeMs}ms</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContestResultPage;
