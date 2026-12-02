/**
 * Judge0 CE Language Registry
 * Standard Judge0 CE language IDs (verifiable via GET /languages on the configured instance),
 * with environment variable overrides for self-hosted or custom Judge0 deployments.
 */
const SUPPORTED_LANGUAGES = Object.freeze({
  java: {
    key: 'java',
    label: 'Java (OpenJDK)',
    judge0Id: parseInt(process.env.JUDGE0_LANG_JAVA || '62', 10),
    monacoLanguage: 'java',
  },
  cpp: {
    key: 'cpp',
    label: 'C++ (GCC)',
    judge0Id: parseInt(process.env.JUDGE0_LANG_CPP || '54', 10),
    monacoLanguage: 'cpp',
  },
  python: {
    key: 'python',
    label: 'Python 3',
    judge0Id: parseInt(process.env.JUDGE0_LANG_PYTHON || '71', 10),
    monacoLanguage: 'python',
  },
  javascript: {
    key: 'javascript',
    label: 'JavaScript (Node.js)',
    judge0Id: parseInt(process.env.JUDGE0_LANG_JAVASCRIPT || '63', 10),
    monacoLanguage: 'javascript',
  },
});

const getLanguageConfig = (langKey) => {
  if (!langKey || typeof langKey !== 'string') return null;
  return SUPPORTED_LANGUAGES[langKey.toLowerCase().trim()] || null;
};

module.exports = {
  SUPPORTED_LANGUAGES,
  getLanguageConfig,
};
