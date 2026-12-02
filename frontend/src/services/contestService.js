import apiClient from './apiClient';

export const listAdminContests = (params = {}) => {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.status) query.set('status', params.status);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return apiClient.get(`/admin/contests${qs ? `?${qs}` : ''}`);
};

export const getAdminContest = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}`);

export const createAdminContest = (payload) =>
  apiClient.post('/admin/contests', payload);

export const updateAdminContest = (contestId, payload) =>
  apiClient.patch(`/admin/contests/${contestId}`, payload);

export const updateAdminContestStatus = (contestId, status) =>
  apiClient.patch(`/admin/contests/${contestId}/status`, { status });

export const deleteAdminContest = (contestId) =>
  apiClient.delete(`/admin/contests/${contestId}`);

export const listContestQuestions = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}/questions`);

export const createContestQuestion = (contestId, payload) =>
  apiClient.post(`/admin/contests/${contestId}/questions`, payload);

export const updateContestQuestion = (contestId, questionId, payload) =>
  apiClient.patch(`/admin/contests/${contestId}/questions/${questionId}`, payload);

export const deleteContestQuestion = (contestId, questionId) =>
  apiClient.delete(`/admin/contests/${contestId}/questions/${questionId}`);

export const reorderContestQuestions = (contestId, orderedQuestionIds) =>
  apiClient.patch(`/admin/contests/${contestId}/questions/reorder`, { orderedQuestionIds });

export const getContestParticipants = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}/participants`);

export const getContestSubmissions = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}/submissions`);

export const getContestStats = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}/stats`);

export const getContestLeaderboard = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}/leaderboard`);

export const getAdminContestReport = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}/report`);

export const exportAdminContestCsv = (contestId) =>
  apiClient.get(`/admin/contests/${contestId}/export`, { responseType: 'blob' });
