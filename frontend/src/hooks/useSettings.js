import { useCallback, useState } from 'react';
import {
  loadSettings,
  resetSettings as resetStoredSettings,
  saveSettings,
} from '../services/settingsStorage.js';

export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);

  const updateSettings = useCallback((updater) => {
    setSettings((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      saveSettings(next);
      return next;
    });
  }, []);

  const setLanguage = useCallback(
    (language) => {
      updateSettings((prev) => ({ ...prev, language }));
    },
    [updateSettings]
  );

  const updateShopProfile = useCallback(
    (shopProfile) => {
      updateSettings((prev) => ({
        ...prev,
        shopProfile: { ...prev.shopProfile, ...shopProfile },
      }));
    },
    [updateSettings]
  );

  const updateVoicePreferences = useCallback(
    (voicePreferences) => {
      updateSettings((prev) => ({
        ...prev,
        voicePreferences: { ...prev.voicePreferences, ...voicePreferences },
      }));
    },
    [updateSettings]
  );

  const resetSettings = useCallback(() => {
    const defaults = resetStoredSettings();
    setSettings(defaults);
    return defaults;
  }, []);

  return {
    settings,
    setLanguage,
    updateShopProfile,
    updateVoicePreferences,
    resetSettings,
  };
}
