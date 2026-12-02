import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Clock, AlertTriangle, CheckCircle2, Play, Send, Home } from 'lucide-react';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import {
  getContestWorkspace,
  saveQuestionDraft,
  runQuestionCode,
  submitQuestionCode,
  getQuestionSubmissions,
  finalSubmitContest,
} from '../../services/participantContestService';
import { SUPPORTED_LANGUAGES, DEFAULT_TEMPLATES } from '../../constants/editorTemplates';
import { getLowTimeWarningState, isZeroAttemptContest } from '../../utils/contestTiming';

const formatCountdown = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
};

const DIFFICULTY_BADGE = {
  EASY: 'text-emerald-400 bg-emerald-950/60 border-emerald-700/50',
  MEDIUM: 'text-amber-400 bg-amber-950/60 border-amber-700/50',
  HARD: 'text-rose-400 bg-rose-950/60 border-rose-700/50',
};

const VERDICT_BADGE = {
  ACCEPTED: 'text-emerald-300 bg-emerald-950/70 border-emerald-600/60',
  PARTIAL: 'text-amber-300 bg-amber-950/70 border-amber-600/60',
  WRONG_ANSWER: 'text-rose-300 bg-rose-950/70 border-rose-600/60',
  COMPILATION_ERROR: 'text-orange-300 bg-orange-950/70 border-orange-600/60',
  RUNTIME_ERROR: 'text-rose-300 bg-rose-950/70 border-rose-600/60',
  TIME_LIMIT_EXCEEDED: 'text-amber-300 bg-amber-950/70 border-amber-600/60',
};

const PROGRESS_DOT = {
  NOT_ATTEMPTED: { color: 'bg-slate-600', label: 'Not Attempted' },
  ATTEMPTED: { color: 'bg-amber-400', label: 'Attempted' },
  SUBMITTED: { color: 'bg-blue-400', label: 'Submitted' },
  SOLVED: { color: 'bg-emerald-400', label: 'Solved' },
};

const ContestWorkspacePage = () => {
  const { contestId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [contest, setContest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [totalScore, setTotalScore] = useState(0);

  // Server-authoritative timer
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const deadlineMsRef = useRef(0);
  const serverOffsetMsRef = useRef(0);

  // Active question & per-question progress map
  const [selectedQuestionId, setSelectedQuestionId] = useState(null);
  const [progressMap, setProgressMap] = useState({});
  const [revealedHintsCount, setRevealedHintsCount] = useState({});

  // Middle & Bottom panel tabs
  const [middleTab, setMiddleTab] = useState('DESCRIPTION'); // 'DESCRIPTION' | 'SUBMISSIONS'
  const [bottomTab, setBottomTab] = useState('INPUT'); // 'INPUT' | 'RESULTS'
  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);

  // Editor settings
  const [fontSize, setFontSize] = useState(14);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [finalSubmitOpen, setFinalSubmitOpen] = useState(false);
  const [finalSubmitting, setFinalSubmitting] = useState(false);
  const [zeroAttemptConfirmed, setZeroAttemptConfirmed] = useState(false);
  const [autoFinalizeState, setAutoFinalizeState] = useState({
    active: false,
    status: 'IDLE', // 'IDLE' | 'SUBMITTING' | 'DONE' | 'ERROR'
    message: '',
  });
  const [autosaveStatus, setAutosaveStatus] = useState('Saved');
  const autoFinalizedRef = useRef(false);

  // Custom input & Execution state
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [execResult, setExecResult] = useState(null);
  const [actionError, setActionError] = useState(null);

  // Adjustable panel widths (desktop percentages)
  const [leftWidthPct, setLeftWidthPct] = useState(18);
  const [middleWidthPct, setMiddleWidthPct] = useState(37);
  const containerRef = useRef(null);

  const autosaveTimerRef = useRef(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getContestWorkspace(contestId);
      const data = res.data;
      setContest(data.contest);
      setQuestions(data.questions || []);
      setTotalScore(data.participation?.totalScore || 0);

      const serverNow = new Date(data.timing.serverTime).getTime();
      serverOffsetMsRef.current = serverNow - Date.now();
      deadlineMsRef.current = new Date(data.timing.deadline).getTime();
      setRemainingSeconds(data.timing.remainingSeconds || 0);

      const map = {};
      for (const qp of data.participation?.questionProgress || []) {
        map[qp.questionId] = {
          status: qp.status || 'NOT_ATTEMPTED',
          selectedLanguage: qp.selectedLanguage || 'python',
          draftCode: qp.draftCode || {},
          bestScore: qp.bestScore || 0,
          submissionCount: qp.submissionCount || 0,
        };
      }
      setProgressMap(map);

      if ((data.questions || []).length > 0) {
        setSelectedQuestionId((prev) => prev || data.questions[0].id);
      }
    } catch (err) {
      setError(err.message || 'Unable to load contest workspace.');
    } finally {
      setLoading(false);
    }
  }, [contestId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Countdown tick synced with server offset
  useEffect(() => {
    if (!deadlineMsRef.current) return undefined;
    const id = window.setInterval(() => {
      const estServerNow = Date.now() + serverOffsetMsRef.current;
      const secs = Math.max(0, Math.floor((deadlineMsRef.current - estServerNow) / 1000));
      setRemainingSeconds(secs);
    }, 1000);
    return () => window.clearInterval(id);
  }, [contest]);

  const selectedQuestion = useMemo(
    () => questions.find((q) => q.id === selectedQuestionId) || null,
    [questions, selectedQuestionId]
  );

  const currentProgress = useMemo(() => {
    if (!selectedQuestion) return { status: 'NOT_ATTEMPTED', selectedLanguage: 'python', draftCode: {}, bestScore: 0 };
    return (
      progressMap[selectedQuestion.id] || {
        status: 'NOT_ATTEMPTED',
        selectedLanguage: 'python',
        draftCode: {},
        bestScore: 0,
      }
    );
  }, [progressMap, selectedQuestion]);

  const currentLanguage = currentProgress.selectedLanguage || 'python';

  const getTemplateFor = (question, lang) => {
    const custom = question?.starterCode?.[lang];
    if (custom && custom.trim().length > 0) return custom;
    return DEFAULT_TEMPLATES[lang] || '';
  };

  const currentCode = useMemo(() => {
    if (!selectedQuestion) return '';
    const saved = currentProgress.draftCode?.[currentLanguage];
    if (saved !== undefined && saved !== null) return saved;
    return getTemplateFor(selectedQuestion, currentLanguage);
  }, [selectedQuestion, currentProgress, currentLanguage]);

  const scheduleAutosave = useCallback(
    (qId, lang, code) => {
      setAutosaveStatus('Saving...');
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
      autosaveTimerRef.current = setTimeout(async () => {
        try {
          const res = await saveQuestionDraft(contestId, qId, { language: lang, sourceCode: code });
          if (res.data?.status) {
            setProgressMap((prev) => ({
              ...prev,
              [qId]: {
                ...(prev[qId] || { selectedLanguage: lang, draftCode: {}, bestScore: 0 }),
                status: res.data.status,
              },
            }));
          }
          setAutosaveStatus('Saved');
        } catch {
          setAutosaveStatus('Autosave failed');
        }
      }, 900);
    },
    [contestId]
  );

  const handleCodeChange = (newVal) => {
    if (!selectedQuestion) return;
    const code = newVal ?? '';
    const qId = selectedQuestion.id;
    setProgressMap((prev) => {
      const existing = prev[qId] || {
        status: 'NOT_ATTEMPTED',
        selectedLanguage: currentLanguage,
        draftCode: {},
        bestScore: 0,
      };
      return {
        ...prev,
        [qId]: {
          ...existing,
          draftCode: { ...(existing.draftCode || {}), [currentLanguage]: code },
        },
      };
    });
    scheduleAutosave(qId, currentLanguage, code);
  };

  const handleLanguageChange = (nextLang) => {
    if (!selectedQuestion) return;
    const qId = selectedQuestion.id;
    const existingCode = progressMap[qId]?.draftCode?.[nextLang];
    const codeToSave = existingCode !== undefined ? existingCode : getTemplateFor(selectedQuestion, nextLang);

    setProgressMap((prev) => {
      const existing = prev[qId] || { status: 'NOT_ATTEMPTED', draftCode: {}, bestScore: 0 };
      return {
        ...prev,
        [qId]: {
          ...existing,
          selectedLanguage: nextLang,
          draftCode: { ...(existing.draftCode || {}), [nextLang]: codeToSave },
        },
      };
    });
    scheduleAutosave(qId, nextLang, codeToSave);
  };

  const handleResetTemplate = () => {
    if (!selectedQuestion) return;
    const tpl = getTemplateFor(selectedQuestion, currentLanguage);
    handleCodeChange(tpl);
    setResetDialogOpen(false);
  };

  const loadSubmissions = useCallback(async () => {
    if (!selectedQuestion) return;
    setSubmissionsLoading(true);
    try {
      const res = await getQuestionSubmissions(contestId, selectedQuestion.id);
      setSubmissions(res.data?.submissions || []);
    } catch {
      setSubmissions([]);
    } finally {
      setSubmissionsLoading(false);
    }
  }, [contestId, selectedQuestion]);

  useEffect(() => {
    if (middleTab === 'SUBMISSIONS') {
      loadSubmissions();
    }
  }, [middleTab, loadSubmissions]);

  const handleRunCode = async () => {
    if (!selectedQuestion) return;
    setRunning(true);
    setActionError(null);
    setBottomTab('RESULTS');
    try {
      const payload = {
        language: currentLanguage,
        sourceCode: currentCode,
        ...(useCustomInput ? { customInput } : {}),
      };
      const res = await runQuestionCode(contestId, selectedQuestion.id, payload);
      setExecResult({ type: 'RUN', payload: res.data });
    } catch (err) {
      setActionError(err.message || 'Execution failed.');
      setExecResult(null);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!selectedQuestion) return;
    setSubmitting(true);
    setActionError(null);
    setBottomTab('RESULTS');
    try {
      const res = await submitQuestionCode(contestId, selectedQuestion.id, {
        language: currentLanguage,
        sourceCode: currentCode,
      });
      const data = res.data;
      setExecResult({ type: 'SUBMIT', payload: data });
      setTotalScore(data.totalScore ?? totalScore);
      setProgressMap((prev) => {
        const existing = prev[selectedQuestion.id] || {
          selectedLanguage: currentLanguage,
          draftCode: {},
          bestScore: 0,
        };
        return {
          ...prev,
          [selectedQuestion.id]: {
            ...existing,
            status: data.questionStatus || existing.status,
            bestScore: data.questionBestScore ?? existing.bestScore,
          },
        };
      });
      if (middleTab === 'SUBMISSIONS') {
        loadSubmissions();
      }
    } catch (err) {
      setActionError(err.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const startDragLeft = (e) => {
    e.preventDefault();
    const onMove = (moveEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      setLeftWidthPct(Math.max(12, Math.min(28, pct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startDragMiddle = (e) => {
    e.preventDefault();
    const onMove = (moveEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const totalPct = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      const nextMid = totalPct - leftWidthPct;
      setMiddleWidthPct(Math.max(22, Math.min(50, nextMid)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const solvedCount = useMemo(
    () => questions.filter((q) => progressMap[q.id]?.status === 'SOLVED').length,
    [questions, progressMap]
  );

  const attemptedCount = useMemo(
    () =>
      questions.filter((q) => {
        const st = progressMap[q.id]?.status;
        return st === 'ATTEMPTED' || st === 'SUBMITTED';
      }).length,
    [questions, progressMap]
  );

  const unansweredCount = Math.max(0, questions.length - solvedCount - attemptedCount);
  const zeroAttempts = isZeroAttemptContest(solvedCount, attemptedCount);
  const lowTimeWarning = getLowTimeWarningState(remainingSeconds);

  const handleFinalSubmit = useCallback(async () => {
    setFinalSubmitting(true);
    setActionError(null);
    try {
      await finalSubmitContest(contestId);
      navigate(`/participant/contests/${contestId}/result`, { replace: true });
    } catch (err) {
      setActionError(err.message || 'Failed to finalize contest.');
      setFinalSubmitOpen(false);
    } finally {
      setFinalSubmitting(false);
    }
  }, [contestId, navigate]);

  const performAutoFinalize = useCallback(async () => {
    setAutoFinalizeState({
      active: true,
      status: 'SUBMITTING',
      message: 'Contest deadline reached. Automatically finalizing your contest submission...',
    });
    try {
      await finalSubmitContest(contestId);
      setAutoFinalizeState({
        active: true,
        status: 'DONE',
        message: 'Contest finalized! Redirecting to your result report...',
      });
      window.setTimeout(() => {
        navigate(`/participant/contests/${contestId}/result`, { replace: true });
      }, 1200);
    } catch (err) {
      if (err?.errorCode === 'CONTEST_ALREADY_SUBMITTED') {
        setAutoFinalizeState({
          active: true,
          status: 'DONE',
          message: 'Contest already finalized. Redirecting to your result report...',
        });
        window.setTimeout(() => {
          navigate(`/participant/contests/${contestId}/result`, { replace: true });
        }, 1000);
        return;
      }
      setAutoFinalizeState({
        active: true,
        status: 'ERROR',
        message: err?.message || 'Network error while finalizing contest. Please retry.',
      });
    }
  }, [contestId, navigate]);

  // Auto-finalize once when server-synced timer reaches zero
  useEffect(() => {
    if (contest && remainingSeconds === 0 && !autoFinalizedRef.current) {
      autoFinalizedRef.current = true;
      performAutoFinalize();
    }
  }, [contest, remainingSeconds, performAutoFinalize]);

  const selectedIndex = questions.findIndex((q) => q.id === selectedQuestionId);
  const deadlineExpired = remainingSeconds <= 0 && Boolean(contest);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030712] text-cyan-300 flex items-center justify-center font-mono text-sm">
        Loading contest workspace...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#030712] text-slate-200 flex flex-col items-center justify-center p-6 font-mono space-y-4">
        <div className="p-5 bg-rose-950/50 border border-rose-500/40 rounded-2xl max-w-md text-center space-y-3">
          <div className="text-rose-300 text-sm font-bold flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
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

  const monacoLang =
    SUPPORTED_LANGUAGES.find((l) => l.key === currentLanguage)?.monaco || 'python';

  return (
    <div className="h-screen flex flex-col bg-[#030712] text-slate-100 overflow-hidden font-sans">
      {/* Top Contest Header */}
      <header className="h-14 bg-[#06101e] border-b border-slate-800 px-4 flex items-center justify-between shrink-0 gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to="/"
            title="Back to Home"
            className="px-2.5 py-1.5 rounded-lg bg-[#091a32] hover:bg-[#0e274c] border border-slate-700/70 text-xs font-mono text-slate-300 hover:text-cyan-300 transition flex items-center gap-1.5 shrink-0"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Home</span>
          </Link>
          <button
            onClick={() => navigate('/participant/dashboard')}
            className="px-3 py-1.5 rounded-lg bg-[#091a32] hover:bg-[#0e274c] border border-slate-700/70 text-xs font-mono text-cyan-300 cursor-pointer shrink-0"
          >
            ← Dashboard
          </button>
          <h1 className="text-sm font-bold font-mono text-white truncate">{contest?.title}</h1>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
          <span className="hidden sm:inline px-2.5 py-1 rounded-lg bg-[#091a32] border border-slate-800 text-slate-300">
            Solved: <strong className="text-emerald-400">{solvedCount}</strong> / {questions.length}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#091a32] border border-slate-800 text-slate-300">
            Score: <strong className="text-cyan-300">{totalScore}</strong>
          </span>
          <span
            className={`px-3 py-1 rounded-lg border font-bold flex items-center gap-1.5 ${
              remainingSeconds <= 300
                ? 'bg-rose-950/70 border-rose-600/60 text-rose-300'
                : 'bg-cyan-950/70 border-cyan-700/60 text-cyan-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{formatCountdown(remainingSeconds)}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setZeroAttemptConfirmed(false);
              setFinalSubmitOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold cursor-pointer shadow"
          >
            Final Submit
          </button>
        </div>
      </header>

      {/* Low-Time Warning Banner (<= 5 minutes remaining) */}
      {lowTimeWarning.show && (
        <div
          role="alert"
          className={`px-4 py-2 border-b text-xs font-mono flex items-center justify-between gap-3 shrink-0 ${
            lowTimeWarning.severity === 'CRITICAL'
              ? 'bg-rose-950/85 border-rose-500/70 text-rose-200 animate-pulse'
              : 'bg-amber-950/75 border-amber-500/60 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{lowTimeWarning.message}</span>
          </div>
          <span className="font-bold shrink-0">
            Remaining: {formatCountdown(remainingSeconds)}
          </span>
        </div>
      )}

      {/* Main 3-Panel Workspace */}
      <div ref={containerRef} className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* PANEL 1: Question Navigator */}
        {!isFullscreen && (
          <>
            <aside
              style={{ width: undefined }}
              className="lg:w-[var(--left-w)] bg-[#050d1a] border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col shrink-0 max-h-48 lg:max-h-none"
            >
              <style>{`@media (min-width: 1024px) { aside { --left-w: ${leftWidthPct}%; } }`}</style>
              <div className="px-3.5 py-2.5 border-b border-slate-800 text-[11px] font-mono font-bold text-cyan-400 uppercase tracking-wider">
                Questions ({questions.length})
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {questions.map((q) => {
                  const qp = progressMap[q.id];
                  const status = qp?.status || 'NOT_ATTEMPTED';
                  const dot = PROGRESS_DOT[status] || PROGRESS_DOT.NOT_ATTEMPTED;
                  const active = q.id === selectedQuestionId;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setSelectedQuestionId(q.id);
                        setExecResult(null);
                        setActionError(null);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                        active
                          ? 'bg-cyan-950/60 border-cyan-500/60 text-white'
                          : 'bg-[#071324]/70 border-slate-800/80 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold truncate">
                          Q{q.order}. {q.title}
                        </span>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dot.color}`} title={dot.label} />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-1">
                        <span>{q.difficulty}</span>
                        <span>{qp?.bestScore || 0}/{q.points} pts</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="p-2 border-t border-slate-800 flex gap-2">
                <button
                  type="button"
                  disabled={selectedIndex <= 0}
                  onClick={() => setSelectedQuestionId(questions[selectedIndex - 1]?.id)}
                  className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-mono cursor-pointer"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  disabled={selectedIndex < 0 || selectedIndex >= questions.length - 1}
                  onClick={() => setSelectedQuestionId(questions[selectedIndex + 1]?.id)}
                  className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-mono cursor-pointer"
                >
                  Next →
                </button>
              </div>
            </aside>

            {/* Splitter 1 */}
            <div
              onMouseDown={startDragLeft}
              className="hidden lg:block w-1 bg-slate-800/80 hover:bg-cyan-500/60 cursor-col-resize shrink-0"
            />
          </>
        )}

        {/* PANEL 2: Problem Description & Submissions */}
        {!isFullscreen && (
          <>
            <section
              style={{ width: undefined }}
              className="lg:w-[var(--mid-w)] bg-[#060f1d] border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col min-h-0 shrink-0 max-h-[38vh] lg:max-h-none"
            >
              <style>{`@media (min-width: 1024px) { section { --mid-w: ${middleWidthPct}%; } }`}</style>
              <div className="flex border-b border-slate-800 bg-[#050c17] px-3 pt-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMiddleTab('DESCRIPTION')}
                  className={`px-3 py-1.5 text-xs font-mono font-bold rounded-t-lg cursor-pointer ${
                    middleTab === 'DESCRIPTION'
                      ? 'bg-[#060f1d] text-cyan-300 border-t border-x border-slate-800'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Description
                </button>
                <button
                  type="button"
                  onClick={() => setMiddleTab('SUBMISSIONS')}
                  className={`px-3 py-1.5 text-xs font-mono font-bold rounded-t-lg cursor-pointer ${
                    middleTab === 'SUBMISSIONS'
                      ? 'bg-[#060f1d] text-cyan-300 border-t border-x border-slate-800'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Submissions
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {!selectedQuestion ? (
                  <p className="text-xs font-mono text-slate-400">Select a question to begin.</p>
                ) : middleTab === 'DESCRIPTION' ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-white font-mono">
                          Q{selectedQuestion.order}. {selectedQuestion.title}
                        </h2>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                            DIFFICULTY_BADGE[selectedQuestion.difficulty] || DIFFICULTY_BADGE.EASY
                          }`}
                        >
                          {selectedQuestion.difficulty}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 flex flex-wrap gap-3">
                        <span>Points: <strong className="text-cyan-300">{selectedQuestion.points}</strong></span>
                        <span>Time Limit: {selectedQuestion.timeLimitMs}ms</span>
                        <span>Memory: {selectedQuestion.memoryLimitMb}MB</span>
                      </div>
                    </div>

                    <div className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {selectedQuestion.description}
                    </div>

                    {selectedQuestion.inputFormat && (
                      <div>
                        <h3 className="text-xs font-mono font-bold text-cyan-400 uppercase mb-1">Input Format</h3>
                        <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono">
                          {selectedQuestion.inputFormat}
                        </p>
                      </div>
                    )}

                    {selectedQuestion.outputFormat && (
                      <div>
                        <h3 className="text-xs font-mono font-bold text-cyan-400 uppercase mb-1">Output Format</h3>
                        <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono">
                          {selectedQuestion.outputFormat}
                        </p>
                      </div>
                    )}

                    {selectedQuestion.constraints && (
                      <div>
                        <h3 className="text-xs font-mono font-bold text-cyan-400 uppercase mb-1">Constraints</h3>
                        <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono bg-[#030712] border border-slate-800 rounded-xl p-3">
                          {selectedQuestion.constraints}
                        </pre>
                      </div>
                    )}

                    {selectedQuestion.sampleCases?.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-mono font-bold text-emerald-400 uppercase">Examples</h3>
                        {selectedQuestion.sampleCases.map((sc, i) => (
                          <div
                            key={i}
                            className="bg-[#030712] border border-slate-800 rounded-xl p-3 text-xs font-mono space-y-1.5"
                          >
                            <div className="text-slate-400 font-bold">Example {i + 1}</div>
                            <div>
                              <span className="text-slate-500">Input:</span>
                              <pre className="text-slate-200 whitespace-pre-wrap mt-0.5">{sc.input}</pre>
                            </div>
                            <div>
                              <span className="text-slate-500">Output:</span>
                              <pre className="text-emerald-300 whitespace-pre-wrap mt-0.5">{sc.output}</pre>
                            </div>
                            {sc.explanation && (
                              <div className="text-slate-400 font-sans pt-1">
                                <strong>Explanation:</strong> {sc.explanation}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {selectedQuestion.hints?.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-800">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-mono font-bold text-amber-400 uppercase">
                            Hints ({revealedHintsCount[selectedQuestion.id] || 0} / {selectedQuestion.hints.length})
                          </h3>
                          {(revealedHintsCount[selectedQuestion.id] || 0) < selectedQuestion.hints.length && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedHintsCount((prev) => ({
                                  ...prev,
                                  [selectedQuestion.id]: (prev[selectedQuestion.id] || 0) + 1,
                                }))
                              }
                              className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-700/50 text-amber-300 text-[11px] font-mono cursor-pointer"
                            >
                              Reveal Next Hint
                            </button>
                          )}
                        </div>
                        {selectedQuestion.hints
                          .slice(0, revealedHintsCount[selectedQuestion.id] || 0)
                          .map((hint, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-amber-950/25 border border-amber-800/40 rounded-xl text-xs text-amber-200"
                            >
                              <strong>Hint {idx + 1}:</strong> {hint}
                            </div>
                          ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-mono font-bold text-cyan-300 uppercase">
                        Your Submissions
                      </h3>
                      <button
                        type="button"
                        onClick={loadSubmissions}
                        className="text-[11px] font-mono text-cyan-400 hover:underline cursor-pointer"
                      >
                        ↻ Refresh
                      </button>
                    </div>
                    {submissionsLoading ? (
                      <p className="text-xs font-mono text-slate-400">Loading submissions...</p>
                    ) : submissions.length === 0 ? (
                      <p className="text-xs font-mono text-slate-400">No submissions for this question yet.</p>
                    ) : (
                      submissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="bg-[#030712] border border-slate-800 rounded-xl p-3 text-xs font-mono space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                                VERDICT_BADGE[sub.verdict] || VERDICT_BADGE.WRONG_ANSWER
                              }`}
                            >
                              {sub.verdict}
                            </span>
                            <span className="text-slate-400">
                              {new Date(sub.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-3 text-[11px] text-slate-300 pt-1">
                            <span className="uppercase">{sub.language}</span>
                            <span>Passed: {sub.passedCount}/{sub.totalCount}</span>
                            <span className="text-cyan-300">Score: {sub.score}</span>
                            <span>{sub.executionTimeMs}ms</span>
                          </div>
                          {sub.errorMessage && (
                            <pre className="text-[11px] text-rose-300 whitespace-pre-wrap pt-1">
                              {sub.errorMessage}
                            </pre>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Splitter 2 */}
            <div
              onMouseDown={startDragMiddle}
              className="hidden lg:block w-1 bg-slate-800/80 hover:bg-cyan-500/60 cursor-col-resize shrink-0"
            />
          </>
        )}

        {/* PANEL 3: Code Editor & Execution Output */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#040914]">
          {/* Editor Toolbar */}
          <div className="h-11 bg-[#050c17] border-b border-slate-800 px-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <select
                value={currentLanguage}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="bg-[#091a32] border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-mono text-cyan-300 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.key} value={l.key}>
                    {l.label}
                  </option>
                ))}
              </select>

              <select
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                title="Editor Font Size"
                className="bg-[#091a32] border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-slate-300 focus:outline-none"
              >
                {[12, 14, 16, 18].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}px
                  </option>
                ))}
              </select>

              <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
                {autosaveStatus}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResetDialogOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((f) => !f)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
              >
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language={monacoLang}
              theme="vs-dark"
              value={currentCode}
              onChange={handleCodeChange}
              options={{
                fontSize,
                minimap: { enabled: false },
                automaticLayout: true,
                tabSize: 2,
                autoIndent: 'full',
                matchBrackets: 'always',
                scrollBeyondLastLine: false,
                wordWrap: 'on',
              }}
            />
          </div>

          {/* Action Bar */}
          <div className="h-12 bg-[#050c17] border-t border-slate-800 px-4 flex items-center justify-between gap-3 shrink-0">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBottomTab('INPUT')}
                className={`px-3 py-1 rounded-lg text-xs font-mono cursor-pointer ${
                  bottomTab === 'INPUT' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400'
                }`}
              >
                Test Input
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('RESULTS')}
                className={`px-3 py-1 rounded-lg text-xs font-mono cursor-pointer ${
                  bottomTab === 'RESULTS' ? 'bg-slate-800 text-cyan-300' : 'text-slate-400'
                }`}
              >
                Execution Results
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={running || submitting || deadlineExpired || !selectedQuestion}
                onClick={handleRunCode}
                className="px-4 py-1.5 rounded-xl bg-[#091a32] hover:bg-[#0e274c] border border-cyan-600/60 text-cyan-300 text-xs font-mono font-bold cursor-pointer disabled:opacity-40 flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{running ? 'Running...' : 'Run Code'}</span>
              </button>
              <button
                type="button"
                disabled={running || submitting || deadlineExpired || !selectedQuestion}
                onClick={handleSubmitCode}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-700 to-cyan-600 hover:from-emerald-600 hover:to-cyan-500 text-white text-xs font-mono font-bold cursor-pointer disabled:opacity-40 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Evaluating...' : 'Submit Code'}</span>
              </button>
            </div>
          </div>

          {/* Bottom Console / Results */}
          <div className="h-48 bg-[#030712] border-t border-slate-800 overflow-y-auto p-3.5 text-xs font-mono shrink-0">
            {bottomTab === 'INPUT' ? (
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomInput}
                    onChange={(e) => setUseCustomInput(e.target.checked)}
                  />
                  <span>Use Custom Input (instead of visible sample test cases)</span>
                </label>
                {useCustomInput ? (
                  <textarea
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    rows={4}
                    placeholder="Enter custom stdin here..."
                    className="w-full bg-[#050b16] border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none"
                  />
                ) : (
                  <p className="text-slate-400">
                    Clicking <strong>Run Code</strong> will execute against the question&apos;s{' '}
                    {selectedQuestion?.sampleCases?.length || 0} visible sample test case(s).
                  </p>
                )}
              </div>
            ) : actionError ? (
              <div className="p-3 bg-rose-950/50 border border-rose-500/40 rounded-xl text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            ) : !execResult ? (
              <p className="text-slate-500">Run or submit your code to view execution output and verdicts.</p>
            ) : execResult.type === 'RUN' ? (
              execResult.payload.mode === 'CUSTOM' ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-cyan-300">Custom Run: {execResult.payload.result.verdict}</span>
                    <span className="text-slate-400">{execResult.payload.result.executionTimeMs}ms</span>
                  </div>
                  {execResult.payload.result.errorMessage && (
                    <pre className="p-2 bg-rose-950/40 border border-rose-800/50 rounded-lg text-rose-300 whitespace-pre-wrap">
                      {execResult.payload.result.errorMessage}
                    </pre>
                  )}
                  <div>
                    <div className="text-slate-400">Output:</div>
                    <pre className="p-2 bg-[#050b16] border border-slate-800 rounded-lg text-slate-200 whitespace-pre-wrap">
                      {execResult.payload.result.actualOutput || '(empty)'}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-bold ${
                        VERDICT_BADGE[execResult.payload.summary.verdict] || VERDICT_BADGE.WRONG_ANSWER
                      }`}
                    >
                      {execResult.payload.summary.verdict}
                    </span>
                    <span className="text-slate-300">
                      Sample Cases Passed: {execResult.payload.summary.passedCount} / {execResult.payload.summary.totalCount}
                    </span>
                    <span className="text-slate-500">(Sample run does not record an official submission)</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {execResult.payload.results.map((r) => (
                      <div
                        key={r.index}
                        className={`p-2.5 rounded-xl border ${
                          r.passed ? 'bg-emerald-950/20 border-emerald-800/50' : 'bg-rose-950/20 border-rose-800/50'
                        }`}
                      >
                        <div className="flex justify-between mb-1">
                          <span className="font-bold">Case #{r.index}: {r.passed ? 'PASSED' : r.verdict}</span>
                          <span className="text-slate-400">{r.executionTimeMs}ms</span>
                        </div>
                        {r.errorMessage ? (
                          <pre className="text-rose-300 whitespace-pre-wrap">{r.errorMessage}</pre>
                        ) : (
                          <>
                            <div className="text-slate-400">Expected: <span className="text-slate-200">{r.expectedOutput}</span></div>
                            <div className="text-slate-400">Actual: <span className="text-slate-200">{r.actualOutput}</span></div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded border text-xs font-bold ${
                      VERDICT_BADGE[execResult.payload.submission.verdict] || VERDICT_BADGE.WRONG_ANSWER
                    }`}
                  >
                    {execResult.payload.submission.verdict}
                  </span>
                  <span className="text-slate-200">
                    Hidden Cases Passed: {execResult.payload.submission.passedCount} / {execResult.payload.submission.totalCount}
                  </span>
                  <span className="text-cyan-300 font-bold">
                    Score: {execResult.payload.submission.score}
                  </span>
                  <span className="text-slate-400">
                    {execResult.payload.submission.executionTimeMs}ms • {execResult.payload.submission.memoryKb}KB
                  </span>
                </div>
                {execResult.payload.submission.errorMessage && (
                  <pre className="p-2.5 bg-rose-950/40 border border-rose-800/50 rounded-xl text-rose-300 whitespace-pre-wrap">
                    {execResult.payload.submission.errorMessage}
                  </pre>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      <ConfirmDialog
        isOpen={resetDialogOpen}
        title="Reset Code to Template"
        message="This will replace your current editor code for this language with the starter template. Continue?"
        confirmText="Reset Code"
        onConfirm={handleResetTemplate}
        onCancel={() => setResetDialogOpen(false)}
        isDestructive
      />

      {/* Final Contest Submission Confirmation Modal */}
      {finalSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#071324] border border-amber-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold font-mono text-amber-300 uppercase">
              Finalize Contest Submission
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Once you finalize, your contest session will end permanently and no further code submissions will be accepted.
            </p>
            <div className="grid grid-cols-3 gap-2.5 text-center font-mono text-xs">
              <div className="bg-emerald-950/40 border border-emerald-700/50 rounded-xl p-3">
                <div className="text-lg font-bold text-emerald-300">{solvedCount}</div>
                <div className="text-[10px] text-slate-400">Solved</div>
              </div>
              <div className="bg-amber-950/40 border border-amber-700/50 rounded-xl p-3">
                <div className="text-lg font-bold text-amber-300">{attemptedCount}</div>
                <div className="text-[10px] text-slate-400">Attempted</div>
              </div>
              <div className="bg-slate-900 border border-slate-700 rounded-xl p-3">
                <div className="text-lg font-bold text-slate-300">{unansweredCount}</div>
                <div className="text-[10px] text-slate-400">Unanswered</div>
              </div>
            </div>
            {zeroAttempts && (
              <div className="p-3.5 bg-rose-950/60 border border-rose-500/50 rounded-xl space-y-2.5">
                <p className="text-xs text-rose-200 font-semibold leading-relaxed flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                  <span>
                    You haven&apos;t attempted any questions. Submitting now will finalize your contest with zero marks. This action cannot be undone.
                  </span>
                </p>
                <label className="flex items-center gap-2 text-xs font-mono text-rose-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zeroAttemptConfirmed}
                    onChange={(e) => setZeroAttemptConfirmed(e.target.checked)}
                  />
                  <span>I understand and want to finalize with zero marks</span>
                </label>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={finalSubmitting}
                onClick={() => setFinalSubmitOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
              >
                Continue Solving
              </button>
              <button
                type="button"
                disabled={finalSubmitting || (zeroAttempts && !zeroAttemptConfirmed)}
                onClick={handleFinalSubmit}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
              >
                {finalSubmitting ? 'Finalizing...' : 'Confirm Final Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Automatic Deadline Finalization Overlay */}
      {autoFinalizeState.active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#071324] border border-cyan-500/40 rounded-2xl p-6 space-y-4 text-center shadow-2xl">
            <div className="flex justify-center">
              {autoFinalizeState.status === 'ERROR' ? (
                <AlertTriangle className="w-8 h-8 text-amber-400" />
              ) : autoFinalizeState.status === 'DONE' ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              ) : (
                <Clock className="w-8 h-8 text-cyan-400" />
              )}
            </div>
            <h3 className="text-base font-bold font-mono text-white uppercase">
              {autoFinalizeState.status === 'ERROR'
                ? 'Finalization Error'
                : autoFinalizeState.status === 'DONE'
                  ? 'Contest Finalized'
                  : 'Time Expired'}
            </h3>
            <p className="text-xs text-slate-300 font-mono leading-relaxed">{autoFinalizeState.message}</p>
            {autoFinalizeState.status === 'ERROR' && (
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={performAutoFinalize}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-mono font-bold cursor-pointer"
                >
                  Retry Finalization
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/participant/dashboard')}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-mono cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ContestWorkspacePage;
