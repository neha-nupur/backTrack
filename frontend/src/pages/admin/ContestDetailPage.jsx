import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import ContestFormModal from '../../components/admin/ContestFormModal';
import QuestionFormModal from '../../components/admin/QuestionFormModal';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import {
  getAdminContest,
  updateAdminContest,
  updateAdminContestStatus,
  listContestQuestions,
  createContestQuestion,
  updateContestQuestion,
  deleteContestQuestion,
  reorderContestQuestions,
  getContestParticipants,
  getContestSubmissions,
  getContestStats,
  getContestLeaderboard,
  getAdminContestReport,
  exportAdminContestCsv,
} from '../../services/contestService';

const DIFFICULTY_COLOR = {
  EASY: 'text-emerald-400 bg-emerald-950/50 border-emerald-700/50',
  MEDIUM: 'text-amber-400 bg-amber-950/50 border-amber-700/50',
  HARD: 'text-rose-400 bg-rose-950/50 border-rose-700/50',
};

const ContestDetailPage = () => {
  const { contestId } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('QUESTIONS');
  const [contest, setContest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState(null);
  const [report, setReport] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [contestModalOpen, setContestModalOpen] = useState(false);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [previewQuestion, setPreviewQuestion] = useState(null);
  const [deleteQuestionTarget, setDeleteQuestionTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, qRes] = await Promise.all([
        getAdminContest(contestId),
        listContestQuestions(contestId),
      ]);
      setContest(cRes.data?.contest || null);
      setQuestions(qRes.data?.questions || []);
    } catch (err) {
      setError(err.message || 'Failed to load contest details.');
    } finally {
      setLoading(false);
    }
  }, [contestId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (activeTab === 'PARTICIPANTS') {
      getContestParticipants(contestId).then((r) => setParticipants(r.data?.participants || [])).catch(() => {});
    } else if (activeTab === 'SUBMISSIONS') {
      getContestSubmissions(contestId).then((r) => setSubmissions(r.data?.submissions || [])).catch(() => {});
    } else if (activeTab === 'STATS') {
      Promise.all([getContestStats(contestId), getContestLeaderboard(contestId), getAdminContestReport(contestId)])
        .then(([sRes, lRes, rRes]) => {
          setStats(sRes.data?.stats || null);
          setLeaderboard(lRes.data?.leaderboard || []);
          setReport(rRes.data?.report || null);
        })
        .catch(() => {});
    }
  }, [activeTab, contestId]);

  const handleUpdateContest = async (payload) => {
    setSaving(true);
    setError(null);
    try {
      await updateAdminContest(contestId, payload);
      setFeedback('Contest details updated.');
      setContestModalOpen(false);
      loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update contest.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    setError(null);
    setFeedback(null);
    try {
      await updateAdminContestStatus(contestId, nextStatus);
      setFeedback(`Contest status updated to ${nextStatus}.`);
      loadAll();
    } catch (err) {
      setError(err.message || 'Failed to update contest status.');
    }
  };

  const handleSaveQuestion = async (payload) => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      if (editingQuestion) {
        await updateContestQuestion(contestId, editingQuestion.id, payload);
        setFeedback(`Question "${payload.title}" updated.`);
      } else {
        await createContestQuestion(contestId, payload);
        setFeedback(`Question "${payload.title}" added.`);
      }
      setQuestionModalOpen(false);
      setEditingQuestion(null);
      loadAll();
    } catch (err) {
      setError(err.message || 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveQuestion = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    const reordered = [...questions];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const orderedIds = reordered.map((q) => q.id);
    try {
      const res = await reorderContestQuestions(contestId, orderedIds);
      setQuestions(res.data?.questions || reordered);
      setFeedback('Question order updated.');
    } catch (err) {
      setError(err.message || 'Failed to reorder questions.');
    }
  };

  const handleDeleteQuestion = async () => {
    if (!deleteQuestionTarget) return;
    setError(null);
    try {
      await deleteContestQuestion(contestId, deleteQuestionTarget.id);
      setFeedback(`Question "${deleteQuestionTarget.title}" deleted.`);
      setDeleteQuestionTarget(null);
      loadAll();
    } catch (err) {
      setError(err.message || 'Failed to delete question.');
      setDeleteQuestionTarget(null);
    }
  };

  return (
    <AdminLayout title={contest ? contest.title : 'Contest Management'}>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button
              onClick={() => navigate('/admin/contests')}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 mb-2 cursor-pointer"
            >
              ← Back to Contests
            </button>
            <h1 className="text-2xl font-bold text-white font-mono">
              {contest ? contest.title : 'Loading...'}
            </h1>
            {contest && (
              <p className="text-xs font-mono text-slate-400 mt-1">
                Status: <strong className="text-cyan-300">{contest.status}</strong> • Questions:{' '}
                <strong className="text-cyan-300">{questions.length}</strong> / {contest.expectedQuestionCount} • Total Marks:{' '}
                <strong className="text-cyan-300">{contest.totalMarks}</strong>
              </p>
            )}
          </div>

          {contest && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setContestModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono cursor-pointer"
              >
                Edit Contest
              </button>
              {contest.status !== 'DRAFT' && (
                <button
                  onClick={() => handleStatusChange('DRAFT')}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
                >
                  Save as Draft
                </button>
              )}
              {contest.status === 'DRAFT' && (
                <button
                  onClick={() => handleStatusChange('PUBLISHED')}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-mono font-bold cursor-pointer"
                >
                  Publish Contest
                </button>
              )}
              {contest.status === 'PUBLISHED' && (
                <button
                  onClick={() => handleStatusChange('ACTIVE')}
                  className="px-4 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-mono font-bold cursor-pointer"
                >
                  Activate Now
                </button>
              )}
            </div>
          )}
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

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {[
            { id: 'QUESTIONS', label: `Questions (${questions.length})` },
            { id: 'PARTICIPANTS', label: 'Participants' },
            { id: 'SUBMISSIONS', label: 'Submissions' },
            { id: 'STATS', label: 'Statistics & Leaderboard' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-mono font-bold cursor-pointer transition ${
                activeTab === tab.id
                  ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-500/60'
                  : 'bg-[#071324] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400 font-mono text-xs">Loading contest...</div>
        ) : activeTab === 'QUESTIONS' ? (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-xs text-slate-400 font-mono">
                Add, edit, preview, and reorder coding questions. Hidden test cases remain strictly protected.
              </p>
              <button
                onClick={() => {
                  setEditingQuestion(null);
                  setQuestionModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 text-white text-xs font-mono font-bold cursor-pointer"
              >
                + Add Question
              </button>
            </div>

            {questions.length === 0 ? (
              <div className="p-10 text-center bg-[#071324]/70 border border-slate-800 rounded-2xl text-slate-400 font-mono text-xs">
                No questions added yet. Add at least one question before publishing.
              </div>
            ) : (
              <div className="space-y-3">
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-mono font-bold text-cyan-400">Q{q.order}</span>
                        <h4 className="text-sm font-bold text-white font-mono">{q.title}</h4>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                            DIFFICULTY_COLOR[q.difficulty] || DIFFICULTY_COLOR.EASY
                          }`}
                        >
                          {q.difficulty}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">{q.points} pts</span>
                      </div>
                      <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-400">
                        <span>Samples: {q.sampleCases?.length || 0}</span>
                        <span>Hidden Cases: {q.hiddenCases?.length || 0}</span>
                        <span>Hints: {q.hints?.length || 0}</span>
                        <span>Limits: {q.timeLimitMs}ms / {q.memoryLimitMb}MB</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleMoveQuestion(idx, -1)}
                        disabled={idx === 0}
                        title="Move Up"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-xs font-mono text-slate-200 cursor-pointer"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => handleMoveQuestion(idx, 1)}
                        disabled={idx === questions.length - 1}
                        title="Move Down"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-xs font-mono text-slate-200 cursor-pointer"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => setPreviewQuestion(q)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-mono cursor-pointer"
                      >
                        Preview
                      </button>
                      <button
                        onClick={() => {
                          setEditingQuestion(q);
                          setQuestionModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteQuestionTarget(q)}
                        className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 text-xs font-mono cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'PARTICIPANTS' ? (
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-5">
            {participants.length === 0 ? (
              <p className="text-xs font-mono text-slate-400">No participants have joined this contest yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Participant</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2">Time Spent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <tr key={p.id} className="border-b border-slate-800/50 text-slate-200">
                        <td className="py-2 pr-4">{p.participant?.name || 'Unknown'}</td>
                        <td className="py-2 pr-4 text-slate-400">{p.participant?.email || '-'}</td>
                        <td className="py-2 pr-4">{p.status}</td>
                        <td className="py-2 pr-4 text-cyan-300">{p.totalScore}</td>
                        <td className="py-2">{p.timeSpentSeconds}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activeTab === 'SUBMISSIONS' ? (
          <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-5">
            {submissions.length === 0 ? (
              <p className="text-xs font-mono text-slate-400">No code submissions recorded for this contest yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Participant</th>
                      <th className="py-2 pr-4">Question</th>
                      <th className="py-2 pr-4">Lang</th>
                      <th className="py-2 pr-4">Verdict</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((s) => (
                      <tr key={s.id} className="border-b border-slate-800/50 text-slate-200">
                        <td className="py-2 pr-4">{s.participant?.name || '-'}</td>
                        <td className="py-2 pr-4">Q{s.question?.order} {s.question?.title}</td>
                        <td className="py-2 pr-4 uppercase">{s.language}</td>
                        <td className="py-2 pr-4">{s.verdict}</td>
                        <td className="py-2 pr-4 text-cyan-300">{s.score}</td>
                        <td className="py-2">{s.executionTimeMs}ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-[#071324] border border-slate-800 rounded-xl p-4 font-mono">
                  <div className="text-[10px] text-slate-400 uppercase">Registered</div>
                  <div className="text-xl font-bold text-white mt-1">{stats.registeredCount}</div>
                </div>
                <div className="bg-[#071324] border border-slate-800 rounded-xl p-4 font-mono">
                  <div className="text-[10px] text-slate-400 uppercase">Final Submitted</div>
                  <div className="text-xl font-bold text-cyan-300 mt-1">{stats.submittedCount}</div>
                </div>
                <div className="bg-[#071324] border border-slate-800 rounded-xl p-4 font-mono">
                  <div className="text-[10px] text-slate-400 uppercase">Total Submissions</div>
                  <div className="text-xl font-bold text-white mt-1">{stats.totalSubmissions}</div>
                </div>
                <div className="bg-[#071324] border border-slate-800 rounded-xl p-4 font-mono">
                  <div className="text-[10px] text-slate-400 uppercase">Acceptance Rate</div>
                  <div className="text-xl font-bold text-emerald-400 mt-1">{stats.acceptanceRate}%</div>
                </div>
              </div>
            )}

            <div className="bg-[#071324]/85 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-mono font-bold text-cyan-300 uppercase">
                  Report Summary &amp; Leaderboard
                </h3>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const blob = await exportAdminContestCsv(contestId);
                      const url = window.URL.createObjectURL(new Blob([blob]));
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `contest_${contestId}_results.csv`;
                      a.click();
                      window.URL.revokeObjectURL(url);
                    } catch {
                      setError('Failed to export CSV.');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-700/60 text-emerald-300 text-xs font-mono font-bold cursor-pointer"
                >
                  ⬇ Export Results CSV
                </button>
              </div>
              {report && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-xs font-mono">
                  <div className="bg-[#030914] p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400">Started:</span> <strong className="text-white">{report.totalStarted}</strong>
                  </div>
                  <div className="bg-[#030914] p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400">Avg Score:</span> <strong className="text-cyan-300">{report.averageScore}</strong>
                  </div>
                  <div className="bg-[#030914] p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400">Highest:</span> <strong className="text-emerald-400">{report.highestScore}</strong>
                  </div>
                  <div className="bg-[#030914] p-3 rounded-xl border border-slate-800">
                    <span className="text-slate-400">Lowest:</span> <strong className="text-amber-300">{report.lowestScore}</strong>
                  </div>
                </div>
              )}
              {leaderboard.length === 0 ? (
                <p className="text-xs font-mono text-slate-400">No leaderboard entries yet.</p>
              ) : (
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Rank</th>
                      <th className="py-2 pr-4">Participant</th>
                      <th className="py-2 pr-4">Solved</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((row) => (
                      <tr key={row.rank} className="border-b border-slate-800/50 text-slate-200">
                        <td className="py-2 pr-4 text-cyan-300 font-bold">#{row.rank}</td>
                        <td className="py-2 pr-4">{row.participant?.name || '-'}</td>
                        <td className="py-2 pr-4">{row.solvedCount}</td>
                        <td className="py-2 pr-4 text-emerald-400">{row.totalScore}</td>
                        <td className="py-2">{row.timeSpentSeconds}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Preview Question Modal */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#071324] border border-cyan-500/30 rounded-2xl p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white font-mono">
                Q{previewQuestion.order}: {previewQuestion.title} ({previewQuestion.difficulty} • {previewQuestion.points} pts)
              </h3>
              <button
                onClick={() => setPreviewQuestion(null)}
                className="text-slate-400 hover:text-white font-mono cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-slate-200 whitespace-pre-wrap">{previewQuestion.description}</p>
            {previewQuestion.inputFormat && (
              <div>
                <h4 className="text-xs font-mono text-cyan-400 uppercase mb-1">Input Format</h4>
                <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono">{previewQuestion.inputFormat}</p>
              </div>
            )}
            {previewQuestion.outputFormat && (
              <div>
                <h4 className="text-xs font-mono text-cyan-400 uppercase mb-1">Output Format</h4>
                <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono">{previewQuestion.outputFormat}</p>
              </div>
            )}
            {previewQuestion.constraints && (
              <div>
                <h4 className="text-xs font-mono text-cyan-400 uppercase mb-1">Constraints</h4>
                <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono">{previewQuestion.constraints}</p>
              </div>
            )}
            {previewQuestion.sampleCases?.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-mono text-emerald-400 uppercase">Examples</h4>
                {previewQuestion.sampleCases.map((sc, i) => (
                  <div key={i} className="bg-[#030712] border border-slate-800 rounded-xl p-3 text-xs font-mono space-y-1">
                    <div><span className="text-slate-400">Input:</span> {sc.input}</div>
                    <div><span className="text-slate-400">Output:</span> {sc.output}</div>
                    {sc.explanation && <div className="text-slate-400 font-sans">Explanation: {sc.explanation}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ContestFormModal
        isOpen={contestModalOpen}
        onClose={() => setContestModalOpen(false)}
        onSubmit={handleUpdateContest}
        initialData={contest}
        loading={saving}
      />

      <QuestionFormModal
        isOpen={questionModalOpen}
        onClose={() => {
          setQuestionModalOpen(false);
          setEditingQuestion(null);
        }}
        onSubmit={handleSaveQuestion}
        initialData={editingQuestion}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteQuestionTarget)}
        title="Delete Question"
        message={`Are you sure you want to delete Q${deleteQuestionTarget?.order}: "${deleteQuestionTarget?.title}"?`}
        confirmText="Delete"
        onConfirm={handleDeleteQuestion}
        onCancel={() => setDeleteQuestionTarget(null)}
        isDestructive
      />
    </AdminLayout>
  );
};

export default ContestDetailPage;
