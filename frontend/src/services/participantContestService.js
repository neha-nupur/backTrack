import apiClient from './apiClient';

export const getParticipantContests = () => apiClient.get('/contests');

export const getParticipantContestDetail = (contestId) =>
  apiClient.get(`/contests/${contestId}`);

export const registerForContest = (contestId) =>
  apiClient.post(`/contests/${contestId}/register`);

export const startParticipantContest = (contestId) =>
  apiClient.post(`/contests/${contestId}/start`);

export const getContestWorkspace = (contestId) =>
  apiClient.get(`/contests/${contestId}/workspace`);

export const saveQuestionDraft = (contestId, questionId, payload) =>
  apiClient.put(`/contests/${contestId}/questions/${questionId}/draft`, payload);

export const runQuestionCode = (contestId, questionId, payload) =>
  apiClient.post(`/contests/${contestId}/questions/${questionId}/run`, payload, {
    timeout: 30000,
  });

export const submitQuestionCode = (contestId, questionId, payload) =>
  apiClient.post(`/contests/${contestId}/questions/${questionId}/submit`, payload, {
    timeout: 60000,
  });

export const getQuestionSubmissions = (contestId, questionId) =>
  apiClient.get(`/contests/${contestId}/questions/${questionId}/submissions`);

export const finalSubmitContest = (contestId) =>
  apiClient.post(`/contests/${contestId}/final-submit`);

export const getContestResult = (contestId) =>
  apiClient.get(`/contests/${contestId}/result`);

export const getCompletedContestHistory = () =>
  apiClient.get('/contests/completed/history');
