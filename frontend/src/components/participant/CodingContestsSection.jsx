import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  getParticipantContests,
  getParticipantContestDetail,
  registerForContest,
  startParticipantContest,
} from '../../services/participantContestService';

const CONTEST_FILTERS = [
  { id: 'ALL', label: 'All Contests' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'REG_OPEN', label: 'Registration Open' },
  { id: 'REGISTERED', label: 'My Registered' },
  { id: 'COMPLETED', label: 'Completed' },
];

const STATUS_STYLE = {
  PUBLISHED: 'bg-cyan-950/80 text-cyan-300 border-cyan-700/60',
  ACTIVE: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60',
  COMPLETED: 'bg-blue-950/80 text-blue-300 border-blue-700/60',
};

const PARTICIPATION_STYLE = {
  REGISTERED: 'bg-indigo-950/80 text-indigo-300 border-indigo-700/60',
  IN_PROGRESS: 'bg-emerald-950/80 text-emerald-300 border-emerald-600/60',
  SUBMITTED: 'bg-cyan-950/80 text-cyan-300 border-cyan-600/60',
};

const CodingContestsSection = () => {
  const navigate = useNavigate();
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [filter, setFilter] = useState('ALL');

  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchContests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getParticipantContests();
      setContests(res.data?.contests || []);
    } catch (err) {
      setError(err.message || 'Unable to load coding contests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContests();
  }, [fetchContests]);

  const filteredContests = useMemo(() => {
    return contests.filter((c) => {
      if (filter === 'ACTIVE') return c.category === 'ACTIVE';
      if (filter === 'UPCOMING') return c.category === 'UPCOMING';
      if (filter === 'COMPLETED') return c.category === 'COMPLETED';
      if (filter === 'REG_OPEN') return c.registrationOpen && c.category !== 'COMPLETED';
      if (filter === 'REGISTERED') return Boolean(c.participation);
      return true;
    });
  }, [contests, filter]);

  const handleViewDetails = async (contestId) => {
    setDetailLoading(true);
    setError(null);
    try {
      const res = await getParticipantContestDetail(contestId);
      setDetailModal(res.data || null);
    } catch (err) {
      setError(err.message || 'Unable to load contest details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRegister = async (contestId) => {
    setActionLoadingId(contestId);
    setError(null);
    setFeedback(null);
    try {
      await registerForContest(contestId);
      setFeedback('Successfully registered for the coding contest.');
      await fetchContests();
      if (detailModal?.contest?.id === contestId) {
        await handleViewDetails(contestId);
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleStart = async (contestId) => {
    setActionLoadingId(contestId);
    setError(null);
    setFeedback(null);
    try {
      await startParticipantContest(contestId);
      navigate(`/participant/contests/${contestId}/workspace`);
    } catch (err) {
      setError(err.message || 'Unable to start contest.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderActionButtons = (c) => {
    const isBusy = actionLoadingId === c.id;
    const isRegistered = Boolean(c.participation);
    const pStatus = c.participation?.status;
    const isCompleted = c.category === 'COMPLETED';
    const isActiveWindow = c.category === 'ACTIVE';

    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleViewDetails(c.id)}
          className="px-3.5 py-2 rounded-xl bg-[#091a32] hover:bg-[#0e274c] border border-slate-700/70 text-cyan-300 text-xs font-mono font-semibold cursor-pointer"
        >
          View Details
        </button>

        {!isRegistered && !isCompleted && c.registrationOpen && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleRegister(c.id)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
          >
            {isBusy ? 'Registering...' : 'Register'}
          </button>
        )}

        {isRegistered && pStatus === 'REGISTERED' && isActiveWindow && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleStart(c.id)}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
          >
            {isBusy ? 'Starting...' : 'Start Contest'}
          </button>
        )}

        {isRegistered && pStatus === 'IN_PROGRESS' && (
          <button
            type="button"
            onClick={() => navigate(`/participant/contests/${c.id}/workspace`)}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-mono font-bold cursor-pointer"
          >
            Enter Workspace →
          </button>
        )}

        {isRegistered && pStatus === 'SUBMITTED' && (
          <button
            type="button"
            onClick={() => navigate(`/participant/contests/${c.id}/result`)}
            className="px-4 py-2 rounded-xl bg-cyan-950/80 hover:bg-cyan-900/80 border border-cyan-600/60 text-cyan-300 text-xs font-mono font-bold cursor-pointer"
          >
            View Result ({c.participation?.totalScore ?? 0} pts) →
          </button>
        )}
      </div>
    );
  };

  return (
    <section className="space-y-4 pt-4 border-t border-slate-800/80">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Code2 className="w-5 h-5 text-cyan-400" />
          <h2 className="text-base font-bold text-slate-100 tracking-wider uppercase">
            CODING CONTESTS
          </h2>
          <span className="text-[10px] uppercase font-mono px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-700/60 font-semibold">
            {contests.length} PUBLISHED
          </span>
        </div>
        <button
          type="button"
          onClick={fetchContests}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl bg-[#09182f]/90 hover:bg-[#0f2549] border border-slate-700/70 text-slate-300 text-xs font-mono cursor-pointer self-start sm:self-auto"
        >
          ↻ Refresh Contests
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {CONTEST_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold border transition cursor-pointer ${
              filter === f.id
                ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/70'
                : 'bg-[#08162b]/80 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 bg-rose-950/50 border border-rose-500/40 rounded-xl text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="p-3 bg-emerald-950/50 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-[#071324]/70 border border-slate-800/80 rounded-2xl p-10 text-center text-xs text-slate-400 font-mono">
          Loading coding contests...
        </div>
      ) : filteredContests.length === 0 ? (
        <div className="bg-[#071324]/50 border border-slate-800/70 rounded-2xl p-10 text-center text-xs text-slate-400 font-mono">
          No coding contests match this filter right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredContests.map((c) => (
            <div
              key={c.id}
              className="bg-[#071324]/85 border border-slate-800/90 hover:border-cyan-500/50 rounded-2xl p-5 shadow-xl transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-white font-mono">{c.title}</h3>
                  <span
                    className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border font-bold ${
                      STATUS_STYLE[c.status] || STATUS_STYLE.PUBLISHED
                    }`}
                  >
                    {c.category}
                  </span>
                  {c.participation && (
                    <span
                      className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border font-bold ${
                        PARTICIPATION_STYLE[c.participation.status] || PARTICIPATION_STYLE.REGISTERED
                      }`}
                    >
                      {c.participation.status}
                    </span>
                  )}
                  {!c.registrationOpen && c.category !== 'COMPLETED' && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-300 border border-amber-700/60">
                      REG CLOSED
                    </span>
                  )}
                </div>

                {c.description && (
                  <p className="text-xs text-slate-400 font-sans line-clamp-2">{c.description}</p>
                )}

                <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-400 pt-1">
                  <span>Questions: <strong className="text-cyan-300">{c.questionCount}</strong></span>
                  <span>Total Marks: <strong className="text-cyan-300">{c.totalMarks}</strong></span>
                  <span>Duration: {c.durationMinutes} min</span>
                  <span>
                    Participants: {c.registeredCount}
                    {c.maxParticipants ? ` / ${c.maxParticipants}` : ''}
                  </span>
                  <span>
                    Schedule: {new Date(c.startTime).toLocaleString()} – {new Date(c.endTime).toLocaleString()}
                  </span>
                </div>
              </div>

              {renderActionButtons(c)}
            </div>
          ))}
        </div>
      )}

      {/* Contest Details & Instructions Modal */}
      {(detailModal || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-[#071324] border border-cyan-500/30 rounded-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
            {detailLoading && !detailModal ? (
              <div className="p-8 text-center text-xs font-mono text-slate-400">Loading contest details...</div>
            ) : (
              detailModal && (
                <>
                  <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="text-lg font-bold text-white font-mono">{detailModal.contest.title}</h3>
                      <p className="text-xs font-mono text-cyan-400 mt-0.5">
                        {detailModal.contest.category} • {detailModal.contest.questionCount} Questions • {detailModal.contest.totalMarks} Marks • {detailModal.contest.durationMinutes} min
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailModal(null)}
                      className="text-slate-400 hover:text-white font-mono text-lg cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  {detailModal.contest.description && (
                    <div className="space-y-1">
                      <h4 className="text-xs font-mono text-cyan-300 uppercase font-bold">Description</h4>
                      <p className="text-xs text-slate-300 font-sans whitespace-pre-wrap">
                        {detailModal.contest.description}
                      </p>
                    </div>
                  )}

                  <div className="bg-[#030914] border border-slate-800 rounded-xl p-4 space-y-2 text-xs font-mono">
                    <h4 className="text-cyan-300 uppercase font-bold">Instructions &amp; Scoring Rules</h4>
                    <div className="text-slate-300">
                      Scoring Mode: <strong className="text-white">{detailModal.contest.scoringRules?.mode || 'STANDARD'}</strong>
                      {detailModal.contest.scoringRules?.penaltyMinutes > 0 && (
                        <span> • Wrong Submission Penalty: {detailModal.contest.scoringRules.penaltyMinutes} min</span>
                      )}
                    </div>
                    {detailModal.contest.scoringRules?.notes && (
                      <p className="text-slate-400 font-sans">{detailModal.contest.scoringRules.notes}</p>
                    )}
                    <div className="text-slate-400">
                      Window: {new Date(detailModal.contest.startTime).toLocaleString()} – {new Date(detailModal.contest.endTime).toLocaleString()}
                    </div>
                    <div className="text-slate-400">
                      Registered: {detailModal.contest.registeredCount}
                      {detailModal.contest.maxParticipants ? ` / ${detailModal.contest.maxParticipants}` : ' (Unlimited)'}
                    </div>
                  </div>

                  {detailModal.questions?.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-mono text-cyan-300 uppercase font-bold">Questions Overview</h4>
                      <div className="space-y-1.5">
                        {detailModal.questions.map((q) => (
                          <div
                            key={q.id}
                            className="flex items-center justify-between bg-[#030914] border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono"
                          >
                            <span className="text-slate-200">
                              Q{q.order}. {q.title}
                            </span>
                            <span className="text-slate-400">
                              {q.difficulty} • {q.points} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between flex-wrap gap-3">
                    {renderActionButtons({
                      ...detailModal.contest,
                      participation: detailModal.participation,
                    })}
                    <button
                      type="button"
                      onClick={() => setDetailModal(null)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default CodingContestsSection;
