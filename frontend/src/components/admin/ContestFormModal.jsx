import React, { useState, useEffect } from 'react';

const toLocalDatetimeInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const ContestFormModal = ({ isOpen, onClose, onSubmit, initialData = null, loading = false }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [maxParticipants, setMaxParticipants] = useState('');
  const [expectedQuestionCount, setExpectedQuestionCount] = useState(5);
  const [scoringMode, setScoringMode] = useState('STANDARD');
  const [penaltyMinutes, setPenaltyMinutes] = useState(0);
  const [scoringNotes, setScoringNotes] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialData) {
      setTitle(initialData.title || '');
      setDescription(initialData.description || '');
      setBannerUrl(initialData.bannerUrl || '');
      setStartTime(toLocalDatetimeInput(initialData.startTime));
      setEndTime(toLocalDatetimeInput(initialData.endTime));
      setDurationMinutes(initialData.durationMinutes || 90);
      setRegistrationOpen(initialData.registrationOpen !== false);
      setMaxParticipants(initialData.maxParticipants ?? '');
      setExpectedQuestionCount(initialData.expectedQuestionCount ?? 5);
      setScoringMode(initialData.scoringRules?.mode || 'STANDARD');
      setPenaltyMinutes(initialData.scoringRules?.penaltyMinutes ?? 0);
      setScoringNotes(initialData.scoringRules?.notes || '');
    } else {
      const now = new Date();
      const later = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      setTitle('');
      setDescription('');
      setBannerUrl('');
      setStartTime(toLocalDatetimeInput(now.toISOString()));
      setEndTime(toLocalDatetimeInput(later.toISOString()));
      setDurationMinutes(90);
      setRegistrationOpen(true);
      setMaxParticipants('');
      setExpectedQuestionCount(5);
      setScoringMode('STANDARD');
      setPenaltyMinutes(0);
      setScoringNotes('');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Contest title is required.');
      return;
    }
    if (!startTime || !endTime) {
      setError('Start and end date/time are required.');
      return;
    }
    if (new Date(endTime) <= new Date(startTime)) {
      setError('End time must be after start time.');
      return;
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      bannerUrl: bannerUrl.trim(),
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      durationMinutes: Number(durationMinutes),
      registrationOpen,
      maxParticipants: maxParticipants === '' ? null : Number(maxParticipants),
      expectedQuestionCount: Number(expectedQuestionCount),
      scoringRules: {
        mode: scoringMode,
        penaltyMinutes: Number(penaltyMinutes) || 0,
        notes: scoringNotes.trim(),
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-[#071324] border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#050d1a]">
          <h3 className="text-sm font-bold font-mono text-cyan-300 uppercase tracking-wider">
            {initialData ? 'Edit Coding Contest' : 'Create New Coding Contest'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="text-slate-400 hover:text-white font-mono text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-950/50 border border-rose-500/40 rounded-xl text-rose-300 text-xs font-mono">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-mono text-cyan-400/90 mb-1">Contest Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., backTrack Weekly Round #1"
              required
              className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400/90 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Describe the contest format, eligibility, and rules..."
              className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-sans focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400/90 mb-1">Banner / Thumbnail URL (optional)</label>
            <input
              type="url"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://..."
              className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Start Date &amp; Time *</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">End Date &amp; Time *</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Duration (mins) *</label>
              <input
                type="number"
                min={1}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Target Questions</label>
              <input
                type="number"
                min={1}
                value={expectedQuestionCount}
                onChange={(e) => setExpectedQuestionCount(e.target.value)}
                required
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Max Participants</label>
              <input
                type="number"
                min={1}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                placeholder="Unlimited"
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Scoring Mode</label>
              <select
                value={scoringMode}
                onChange={(e) => setScoringMode(e.target.value)}
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              >
                <option value="STANDARD">Standard (All-or-Nothing)</option>
                <option value="PARTIAL">Partial Scoring (Per Test Case)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Wrong Submission Penalty (mins)</label>
              <input
                type="number"
                min={0}
                value={penaltyMinutes}
                onChange={(e) => setPenaltyMinutes(e.target.value)}
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400/90 mb-1">Scoring Rules Notes</label>
            <input
              type="text"
              value={scoringNotes}
              onChange={(e) => setScoringNotes(e.target.value)}
              placeholder="e.g., Tie-breaker by earliest submission time"
              className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-sans focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs font-mono text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={registrationOpen}
              onChange={(e) => setRegistrationOpen(e.target.checked)}
              className="rounded border-slate-700 bg-[#050b16] text-cyan-500"
            />
            <span>Registration Open for Participants</span>
          </label>

          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 hover:from-blue-600 hover:to-cyan-500 text-white text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Saving...' : initialData ? 'Save Changes' : 'Save as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContestFormModal;
