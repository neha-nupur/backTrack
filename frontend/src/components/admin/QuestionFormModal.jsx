import React, { useState, useEffect } from 'react';

const emptySample = () => ({ input: '', output: '', explanation: '' });
const emptyHidden = () => ({ input: '', output: '' });

const QuestionFormModal = ({ isOpen, onClose, onSubmit, initialData = null, loading = false }) => {
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState('EASY');
  const [points, setPoints] = useState(100);
  const [timeLimitMs, setTimeLimitMs] = useState(2000);
  const [memoryLimitMb, setMemoryLimitMb] = useState(256);
  const [description, setDescription] = useState('');
  const [inputFormat, setInputFormat] = useState('');
  const [outputFormat, setOutputFormat] = useState('');
  const [constraints, setConstraints] = useState('');
  const [sampleCases, setSampleCases] = useState([emptySample()]);
  const [hiddenCases, setHiddenCases] = useState([emptyHidden()]);
  const [hintsText, setHintsText] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialData) {
      setTitle(initialData.title || '');
      setDifficulty(initialData.difficulty || 'EASY');
      setPoints(initialData.points ?? 100);
      setTimeLimitMs(initialData.timeLimitMs ?? 2000);
      setMemoryLimitMb(initialData.memoryLimitMb ?? 256);
      setDescription(initialData.description || '');
      setInputFormat(initialData.inputFormat || '');
      setOutputFormat(initialData.outputFormat || '');
      setConstraints(initialData.constraints || '');
      setSampleCases(initialData.sampleCases?.length ? initialData.sampleCases : [emptySample()]);
      setHiddenCases(initialData.hiddenCases?.length ? initialData.hiddenCases : [emptyHidden()]);
      setHintsText((initialData.hints || []).join('\n'));
    } else {
      setTitle('');
      setDifficulty('EASY');
      setPoints(100);
      setTimeLimitMs(2000);
      setMemoryLimitMb(256);
      setDescription('');
      setInputFormat('');
      setOutputFormat('');
      setConstraints('');
      setSampleCases([emptySample()]);
      setHiddenCases([emptyHidden()]);
      setHintsText('');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSampleChange = (idx, field, val) => {
    setSampleCases((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: val } : c)));
  };

  const handleHiddenChange = (idx, field, val) => {
    setHiddenCases((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: val } : c)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !description.trim()) {
      setError('Question title and problem description are required.');
      return;
    }

    const validSamples = sampleCases.filter((c) => c.output.trim() !== '');
    const validHidden = hiddenCases.filter((c) => c.output.trim() !== '');

    const hints = hintsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);

    onSubmit({
      title: title.trim(),
      difficulty,
      points: Number(points),
      timeLimitMs: Number(timeLimitMs),
      memoryLimitMb: Number(memoryLimitMb),
      description: description.trim(),
      inputFormat: inputFormat.trim(),
      outputFormat: outputFormat.trim(),
      constraints: constraints.trim(),
      sampleCases: validSamples,
      hiddenCases: validHidden,
      hints,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#071324] border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden my-6">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#050d1a]">
          <h3 className="text-sm font-bold font-mono text-cyan-300 uppercase tracking-wider">
            {initialData ? `Edit Question: ${initialData.title}` : 'Add Coding Question'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-950/50 border border-rose-500/40 rounded-xl text-rose-300 text-xs font-mono">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Question Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Two Sum"
                required
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Points *</label>
              <input
                type="number"
                min={1}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                required
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Time Limit (ms)</label>
              <input
                type="number"
                min={100}
                max={30000}
                value={timeLimitMs}
                onChange={(e) => setTimeLimitMs(e.target.value)}
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Memory Limit (MB)</label>
              <input
                type="number"
                min={16}
                max={1024}
                value={memoryLimitMb}
                onChange={(e) => setMemoryLimitMb(e.target.value)}
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400/90 mb-1">Problem Statement *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              required
              placeholder="Write the full problem statement..."
              className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-sm text-slate-200 font-sans focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Input Format</label>
              <textarea
                value={inputFormat}
                onChange={(e) => setInputFormat(e.target.value)}
                rows={3}
                placeholder="Describe input format..."
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-xs text-slate-200 font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Output Format</label>
              <textarea
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
                rows={3}
                placeholder="Describe expected output..."
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-xs text-slate-200 font-mono focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-cyan-400/90 mb-1">Constraints</label>
              <textarea
                value={constraints}
                onChange={(e) => setConstraints(e.target.value)}
                rows={3}
                placeholder="e.g., 1 <= N <= 10^5"
                className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-xs text-slate-200 font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* Sample Test Cases */}
          <div className="space-y-2 border border-slate-800 rounded-xl p-4 bg-[#050c18]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase">
                Visible Sample Test Cases
              </span>
              <button
                type="button"
                onClick={() => setSampleCases((prev) => [...prev, emptySample()])}
                className="px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-700/50 text-emerald-300 text-[11px] font-mono cursor-pointer"
              >
                + Add Sample
              </button>
            </div>
            {sampleCases.map((sc, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-slate-800/70">
                <textarea
                  value={sc.input}
                  onChange={(e) => handleSampleChange(idx, 'input', e.target.value)}
                  rows={2}
                  placeholder="Sample Input"
                  className="bg-[#030712] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200"
                />
                <textarea
                  value={sc.output}
                  onChange={(e) => handleSampleChange(idx, 'output', e.target.value)}
                  rows={2}
                  placeholder="Sample Output"
                  className="bg-[#030712] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200"
                />
                <div className="flex gap-2">
                  <textarea
                    value={sc.explanation}
                    onChange={(e) => handleSampleChange(idx, 'explanation', e.target.value)}
                    rows={2}
                    placeholder="Explanation (optional)"
                    className="flex-1 bg-[#030712] border border-slate-800 rounded-lg p-2 text-xs font-sans text-slate-200"
                  />
                  {sampleCases.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSampleCases((prev) => prev.filter((_, i) => i !== idx))}
                      className="px-2 text-rose-400 hover:text-rose-300 text-xs font-mono cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Hidden Test Cases */}
          <div className="space-y-2 border border-slate-800 rounded-xl p-4 bg-[#050c18]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-amber-400 uppercase">
                Hidden Evaluation Test Cases (Never Exposed to Participants)
              </span>
              <button
                type="button"
                onClick={() => setHiddenCases((prev) => [...prev, emptyHidden()])}
                className="px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-700/50 text-amber-300 text-[11px] font-mono cursor-pointer"
              >
                + Add Hidden Case
              </button>
            </div>
            {hiddenCases.map((hc, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-slate-800/70">
                <textarea
                  value={hc.input}
                  onChange={(e) => handleHiddenChange(idx, 'input', e.target.value)}
                  rows={2}
                  placeholder="Hidden Input"
                  className="bg-[#030712] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200"
                />
                <div className="flex gap-2">
                  <textarea
                    value={hc.output}
                    onChange={(e) => handleHiddenChange(idx, 'output', e.target.value)}
                    rows={2}
                    placeholder="Expected Hidden Output"
                    className="flex-1 bg-[#030712] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200"
                  />
                  {hiddenCases.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setHiddenCases((prev) => prev.filter((_, i) => i !== idx))}
                      className="px-2 text-rose-400 hover:text-rose-300 text-xs font-mono cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-mono text-cyan-400/90 mb-1">Hints (one hint per line)</label>
            <textarea
              value={hintsText}
              onChange={(e) => setHintsText(e.target.value)}
              rows={2}
              placeholder="Hint 1: Consider using a hash map..."
              className="w-full bg-[#050b16] border border-slate-800 focus:border-cyan-500/70 rounded-xl px-3.5 py-2 text-xs text-slate-200 font-sans focus:outline-none"
            />
          </div>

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
              {loading ? 'Saving...' : initialData ? 'Update Question' : 'Add Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuestionFormModal;
