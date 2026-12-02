const env = require('../../config/env');
const AppError = require('../../utils/appError');
const { getLanguageConfig } = require('./languages');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const encodeBase64 = (str) => Buffer.from(String(str ?? ''), 'utf8').toString('base64');

const decodeBase64 = (str) => {
  if (!str) return '';
  try {
    return Buffer.from(str, 'base64').toString('utf8');
  } catch {
    return String(str);
  }
};

/**
 * Map Judge0 status.id to standardized backTrack execution verdict.
 * Judge0 CE status IDs:
 *   1: In Queue, 2: Processing, 3: Accepted, 4: Wrong Answer,
 *   5: Time Limit Exceeded, 6: Compilation Error, 7-12: Runtime Errors,
 *   13: Internal Error, 14: Exec Format Error
 */
const mapJudge0StatusToVerdict = (statusId) => {
  if (statusId === 3) return 'ACCEPTED';
  if (statusId === 4) return 'WRONG_ANSWER';
  if (statusId === 5) return 'TIME_LIMIT_EXCEEDED';
  if (statusId === 6) return 'COMPILATION_ERROR';
  if (statusId >= 7 && statusId <= 14) return 'RUNTIME_ERROR';
  return 'RUNTIME_ERROR';
};

const buildHeaders = () => {
  const apiUrl = env.JUDGE0_API_URL;
  const apiKey = env.JUDGE0_API_KEY;
  if (!apiUrl) {
    throw new AppError(
      'Code execution provider (Judge0) is not configured on the server.',
      503,
      'EXECUTION_PROVIDER_NOT_CONFIGURED'
    );
  }

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (apiKey) {
    const customHeader = env.JUDGE0_AUTH_HEADER;
    if (customHeader) {
      headers[customHeader] = apiKey;
    } else if (apiUrl.includes('rapidapi.com')) {
      headers['X-RapidAPI-Key'] = apiKey;
      try {
        headers['X-RapidAPI-Host'] = new URL(apiUrl).host;
      } catch {
        // Ignore invalid URL host extraction; fetch will handle URL error
      }
    } else {
      headers['X-Auth-Token'] = apiKey;
    }
  } else if (apiUrl.includes('rapidapi.com')) {
    throw new AppError(
      'Judge0 API key is missing for the configured RapidAPI endpoint.',
      503,
      'EXECUTION_PROVIDER_NOT_CONFIGURED'
    );
  }

  return { apiUrl, headers };
};

const handleProviderHttpError = async (response) => {
  if (response.status === 429) {
    throw new AppError(
      'Code execution provider rate limit exceeded. Please wait a moment and try again.',
      503,
      'EXECUTION_RATE_LIMITED'
    );
  }
  if (response.status === 401 || response.status === 403) {
    throw new AppError(
      'Code execution provider authentication failed. Please contact the administrator.',
      503,
      'EXECUTION_PROVIDER_AUTH_FAILED'
    );
  }
  throw new AppError(
    `Code execution provider returned HTTP ${response.status}.`,
    503,
    'EXECUTION_PROVIDER_UNAVAILABLE'
  );
};

/**
 * Execute source code on Judge0 using asynchronous submission + token polling.
 * Never uses wait=true.
 */
const executeCode = async (
  { sourceCode, language, stdin = '', timeLimitMs = 2000, memoryLimitMb = 256 },
  fetchImpl = global.fetch
) => {
  const langConfig = getLanguageConfig(language);
  if (!langConfig) {
    throw new AppError(`Unsupported programming language: ${language}`, 400, 'UNSUPPORTED_LANGUAGE');
  }

  if (typeof fetchImpl !== 'function') {
    throw new AppError('HTTP fetch is unavailable in this Node runtime.', 500, 'INTERNAL_ERROR');
  }

  const { apiUrl, headers } = buildHeaders();
  const cpuTimeLimit = Math.min(15, Math.max(0.5, Number(timeLimitMs) / 1000));
  const memoryLimitKb = Math.min(512000, Math.max(16384, Number(memoryLimitMb) * 1024));

  let createResponse;
  try {
    createResponse = await fetchImpl(`${apiUrl}/submissions?base64_encoded=true&wait=false`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        source_code: encodeBase64(sourceCode),
        language_id: langConfig.judge0Id,
        stdin: encodeBase64(stdin),
        cpu_time_limit: cpuTimeLimit,
        memory_limit: memoryLimitKb,
      }),
    });
  } catch {
    throw new AppError(
      'Unable to reach the code execution provider. Please try again later.',
      503,
      'EXECUTION_PROVIDER_UNAVAILABLE'
    );
  }

  if (!createResponse.ok) {
    await handleProviderHttpError(createResponse);
  }

  const created = await createResponse.json();
  const token = created?.token;
  if (!token) {
    throw new AppError(
      'Code execution provider did not return a submission token.',
      503,
      'EXECUTION_PROVIDER_UNAVAILABLE'
    );
  }

  const pollInterval = Math.max(100, env.JUDGE0_POLL_INTERVAL_MS || 500);
  const pollTimeout = Math.max(2000, env.JUDGE0_POLL_TIMEOUT_MS || 15000);
  const deadline = Date.now() + pollTimeout;

  while (Date.now() < deadline) {
    let pollResponse;
    try {
      pollResponse = await fetchImpl(
        `${apiUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=stdout,stderr,compile_output,message,time,memory,status`,
        { method: 'GET', headers }
      );
    } catch {
      throw new AppError(
        'Lost connection to code execution provider while polling.',
        503,
        'EXECUTION_PROVIDER_UNAVAILABLE'
      );
    }

    if (!pollResponse.ok) {
      await handleProviderHttpError(pollResponse);
    }

    const result = await pollResponse.json();
    const statusId = result?.status?.id;

    // 1 = In Queue, 2 = Processing
    if (statusId === 1 || statusId === 2) {
      await sleep(pollInterval);
      continue;
    }

    const stdout = decodeBase64(result.stdout);
    const stderr = decodeBase64(result.stderr);
    const compileOutput = decodeBase64(result.compile_output);
    const message = decodeBase64(result.message);
    const verdict = mapJudge0StatusToVerdict(statusId);

    let errorMessage = null;
    if (verdict === 'COMPILATION_ERROR') {
      errorMessage = compileOutput || stderr || message || 'Compilation error';
    } else if (verdict === 'TIME_LIMIT_EXCEEDED') {
      errorMessage = 'Time Limit Exceeded';
    } else if (verdict !== 'ACCEPTED') {
      errorMessage = stderr || message || result?.status?.description || 'Execution error';
    }

    return {
      verdict,
      statusDescription: result?.status?.description || verdict,
      stdout,
      stderr,
      compileOutput,
      errorMessage,
      executionTimeMs: result?.time ? Math.round(parseFloat(result.time) * 1000) : 0,
      memoryKb: result?.memory ? Math.round(Number(result.memory)) : 0,
    };
  }

  throw new AppError(
    'Code execution timed out waiting for Judge0 queue.',
    504,
    'EXECUTION_POLL_TIMEOUT'
  );
};

module.exports = {
  executeCode,
  mapJudge0StatusToVerdict,
  encodeBase64,
  decodeBase64,
};
