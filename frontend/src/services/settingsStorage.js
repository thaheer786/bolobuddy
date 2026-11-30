const SETTINGS_STORAGE_KEY = 'bolobuddy_settings_v1';

export function getDefaultSettings() {
  return {
    shopProfile: {
      shopName: 'Sri Lakshmi Kirana & General Store',
      ownerName: 'Raju Gupta',
      phone: '+91 98765 43210',
      city: 'Hyderabad, Telangana',
      gstin: '',
    },
    language: 'en-IN',
    voicePreferences: {
      speakConfirmation: true,
      autoListenConfirm: true,
      speechRate: 0.98,
    },
  };
}

export function loadSettings() {
  if (typeof window === 'undefined') return getDefaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return getDefaultSettings();
    const parsed = JSON.parse(raw);
    const defaults = getDefaultSettings();
    return {
      shopProfile: { ...defaults.shopProfile, ...(parsed.shopProfile || {}) },
      language: parsed.language || defaults.language,
      voicePreferences: {
        ...defaults.voicePreferences,
        ...(parsed.voicePreferences || {}),
      },
    };
  } catch {
    return getDefaultSettings();
  }
}

export function saveSettings(settings) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function resetSettings() {
  const defaults = getDefaultSettings();
  saveSettings(defaults);
  return defaults;
}
