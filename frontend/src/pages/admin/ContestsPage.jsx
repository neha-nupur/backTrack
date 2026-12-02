import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import ContestFormModal from '../../components/admin/ContestFormModal';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import {
  listAdminContests,
  createAdminContest,
  updateAdminContest,
  updateAdminContestStatus,
  deleteAdminContest,
} from '../../services/contestService';

const STATUS_BADGE = {
  DRAFT: 'bg-slate-800/80 text-slate-300 border-slate-700',
  PUBLISHED: 'bg-cyan-950/70 text-cyan-300 border-cyan-700/60',
  ACTIVE: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60',
  COMPLETED: 'bg-blue-950/70 text-blue-300 border-blue-700/60',
};

const ContestsPage = () => {
  const navigate = useNavigate();
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingContest, setEditingContest] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchContests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminContests({ search: search.trim(), status: statusFilter });
      setContests(res.data?.contests || []);
    } catch (err) {
      setError(err.message || 'Failed to load contests.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchContests();
  }, [fetchContests]);

  const handleSaveContest = async (payload) => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      if (editingContest) {
        await updateAdminContest(editingContest.id, payload);
        setFeedback('Contest updated successfully.');
      } else {
        const res = await createAdminContest(payload);
        setFeedback('Contest saved as draft.');
        if (res.data?.contest?.id) {
          setFormOpen(false);
          setEditingContest(null);
          navigate(`/admin/contests/${res.data.contest.id}`);
          return;
        }
      }
      setFormOpen(false);
      setEditingContest(null);
      fetchContests();
    } catch (err) {
      setError(err.message || 'Failed to save contest.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (contest, nextStatus) => {
    setError(null);
    setFeedback(null);
    try {
      await updateAdminContestStatus(contest.id, nextStatus);
      setFeedback(`Contest "${contest.title}" marked as ${nextStatus}.`);
      fetchContests();
    } catch (err) {
      setError(err.message || `Failed to update status to ${nextStatus}.`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAdminContest(deleteTarget.id);
      setFeedback(`Contest "${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
      fetchContests();
    } catch (err) {
      setError(err.message || 'Failed to delete contest.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout title="Coding Contests">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white font-mono">Coding Contests</h1>
            <p className="text-xs text-slate-400 mt-1">
              Create multi-question coding contests, configure test cases, publish rounds, and monitor leaderboards.
            </p>
          </div>
          <button
            onClick={() => {
              setEditingContest(null);
              setFormOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white text-xs font-mono font-bold shadow-lg cursor-pointer"
          >
            + Create Contest
          </button>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contests by title or description..."
            className="flex-1 bg-[#071324] border border-slate-800 focus:border-cyan-500/60 rounded-xl px-4 py-2 text-xs font-mono text-slate-200 focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#071324] border border-slate-800 focus:border-cyan-500/60 rounded-xl px-4 py-2 text-xs font-mono text-slate-200 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
          </select>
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
          <div className="p-10 text-center text-slate-400 font-mono text-xs">Loading contests...</div>
        ) : contests.length === 0 ? (
          <div className="p-10 text-center bg-[#071324]/70 border border-slate-800 rounded-2xl text-slate-400 font-mono text-xs">
            No coding contests found. Click &quot;+ Create Contest&quot; to build your first contest.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {contests.map((contest) => (
              <div
                key={contest.id}
                className="bg-[#071324]/85 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-5 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-bold text-white font-mono">{contest.title}</h3>
                    <span
                      className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border font-bold ${
                        STATUS_BADGE[contest.status] || STATUS_BADGE.DRAFT
                      }`}
                    >
                      {contest.status}
                    </span>
                  </div>
                  {contest.description && (
                    <p className="text-xs text-slate-400 line-clamp-2">{contest.description}</p>
                  )}
                  <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-400 pt-1">
                    <span>
                      Questions: <strong className="text-cyan-300">{contest.questionCount}</strong> / {contest.expectedQuestionCount}
                    </span>
                    <span>
                      Total Marks: <strong className="text-cyan-300">{contest.totalMarks}</strong>
                    </span>
                    <span>Duration: {contest.durationMinutes} min</span>
                    <span>
                      Window: {new Date(contest.startTime).toLocaleString()} – {new Date(contest.endTime).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => navigate(`/admin/contests/${contest.id}`)}
                    className="px-3.5 py-2 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-600/50 text-cyan-300 text-xs font-mono font-bold cursor-pointer"
                  >
                    Manage Questions &amp; Stats →
                  </button>
                  <button
                    onClick={() => {
                      setEditingContest(contest);
                      setFormOpen(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono cursor-pointer"
                  >
                    Edit
                  </button>
                  {contest.status === 'DRAFT' && (
                    <button
                      onClick={() => handleStatusChange(contest, 'PUBLISHED')}
                      className="px-3 py-2 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-700/60 text-emerald-300 text-xs font-mono cursor-pointer"
                    >
                      Publish
                    </button>
                  )}
                  {contest.status === 'PUBLISHED' && (
                    <button
                      onClick={() => handleStatusChange(contest, 'ACTIVE')}
                      className="px-3 py-2 rounded-xl bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-700/60 text-emerald-300 text-xs font-mono cursor-pointer"
                    >
                      Activate
                    </button>
                  )}
                  {contest.status === 'ACTIVE' && (
                    <button
                      onClick={() => handleStatusChange(contest, 'COMPLETED')}
                      className="px-3 py-2 rounded-xl bg-blue-950/70 hover:bg-blue-900/70 border border-blue-700/60 text-blue-300 text-xs font-mono cursor-pointer"
                    >
                      Complete
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteTarget(contest)}
                    className="px-3 py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 text-xs font-mono cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ContestFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingContest(null);
        }}
        onSubmit={handleSaveContest}
        initialData={editingContest}
        loading={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Contest"
        message={`Are you sure you want to delete "${deleteTarget?.title}" and all its questions?`}
        confirmText={deleting ? 'Deleting...' : 'Delete'}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        isDestructive
      />
    </AdminLayout>
  );
};

export default ContestsPage;
