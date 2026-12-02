export const getLowTimeWarningState = (remainingSeconds) => {
  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0 || remainingSeconds > 300) {
    return { show: false, severity: 'NONE', message: '' };
  }

  if (remainingSeconds <= 60) {
    return {
      show: true,
      severity: 'CRITICAL',
      message: 'Time is running out! Less than 1 minute remaining — your contest will be automatically submitted when the timer reaches zero.',
    };
  }

  return {
    show: true,
    severity: 'WARNING',
    message: 'Time is running out! Your contest will be automatically submitted when the timer reaches zero.',
  };
};

export const isZeroAttemptContest = (solvedCount, attemptedCount) =>
  Number(solvedCount) === 0 && Number(attemptedCount) === 0;
