const optOutKey = 'flashcardOptionalStorageDisabled';
let sessionOptOut = false;

export function optionalStorageEnabled(): boolean {
  try { return !sessionOptOut && localStorage.getItem(optOutKey) !== 'true'; }
  catch { return false; }
}

export function setOptionalStorageEnabled(enabled: boolean): boolean {
  sessionOptOut = !enabled;
  try {
    if (enabled) {
      localStorage.removeItem(optOutKey);
    } else {
      localStorage.setItem(optOutKey, 'true');
      const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter((key): key is string => !!key);
      for (const key of keys) {
        if (['colorScheme', 'darkModeOn', 'flashcardLanguage', 'flashcardRecordingCacheV1'].includes(key) || key.startsWith('flashcardVoice:')) localStorage.removeItem(key);
      }
    }
    return true;
  } catch { return false; }
}
