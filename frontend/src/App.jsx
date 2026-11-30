import { useMemo, useState } from 'react';
import { AppShell } from './components/AppShell.jsx';
import { ManualEntryModal } from './components/ManualEntryModal.jsx';
import { AddCustomerModal } from './components/AddCustomerModal.jsx';
import { DashboardScreen } from './screens/DashboardScreen.jsx';
import { VoiceAssistantScreen } from './screens/VoiceAssistantScreen.jsx';
import { TransactionsScreen } from './screens/TransactionsScreen.jsx';
import { CustomersScreen } from './screens/CustomersScreen.jsx';
import { ReportsScreen } from './screens/ReportsScreen.jsx';
import { SettingsScreen } from './screens/SettingsScreen.jsx';
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js';
import { useTransactions } from './hooks/useTransactions.js';
import { useCustomers } from './hooks/useCustomers.js';
import { useSettings } from './hooks/useSettings.js';
import { getCopy } from './i18n/translations.js';

export function App() {
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [manualModalState, setManualModalState] = useState({
    isOpen: false,
    initialData: null,
  });
  const [customerModalOpen, setCustomerModalOpen] = useState(false);

  const {
    settings,
    setLanguage,
    updateShopProfile,
    updateVoicePreferences,
  } = useSettings();

  const copy = useMemo(() => getCopy(settings.language), [settings.language]);
  const speechRecognition = useSpeechRecognition();
  const speechSynthesis = useSpeechSynthesis();

  const {
    transactions,
    summary,
    todaySummary,
    weeklySummary,
    monthlySummary,
    dailySeries,
    expenseBreakdown,
    recentTransactions,
    storageMode,
    switchStorageMode,
    isLoading,
    storageError,
    addTransaction,
    deleteTransaction,
    settleCredit,
    resetToSamples,
    clearAllTransactions,
  } = useTransactions();

  const {
    customers,
    addCustomer,
    resetCustomersToSamples,
    clearAllCustomers,
  } = useCustomers(transactions);

  const openManualModal = (initialData = null) => {
    setManualModalState({ isOpen: true, initialData });
  };

  const closeManualModal = () => {
    setManualModalState({ isOpen: false, initialData: null });
  };

  const handleLoadSampleData = async () => {
    await resetToSamples();
    resetCustomersToSamples();
  };

  const handleClearAllData = async () => {
    await clearAllTransactions();
    clearAllCustomers();
  };

  return (
    <AppShell
      activeScreen={activeScreen}
      onNavigate={setActiveScreen}
      language={settings.language}
      onLanguageChange={setLanguage}
      shopName={settings.shopProfile.shopName}
      copy={copy}
      isListening={speechRecognition.isListening}
    >
      {storageError && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
        >
          {storageError}
        </div>
      )}

      {activeScreen === 'dashboard' && (
        <DashboardScreen
          copy={copy}
          shopProfile={settings.shopProfile}
          todaySummary={todaySummary}
          overallSummary={summary}
          recentTransactions={recentTransactions}
          onNavigate={setActiveScreen}
          onOpenManualTransaction={openManualModal}
          onOpenAddCustomer={() => setCustomerModalOpen(true)}
        />
      )}

      {activeScreen === 'voice' && (
        <VoiceAssistantScreen
          language={settings.language}
          onLanguageChange={setLanguage}
          copy={copy}
          voicePreferences={settings.voicePreferences}
          speechRecognition={speechRecognition}
          speechSynthesis={speechSynthesis}
          transactions={transactions}
          todaySummary={todaySummary}
          weeklySummary={weeklySummary}
          monthlySummary={monthlySummary}
          overallSummary={summary}
          onSaveTransaction={addTransaction}
          onOpenManualModal={openManualModal}
        />
      )}

      {activeScreen === 'transactions' && (
        <TransactionsScreen
          transactions={transactions}
          copy={copy}
          isLoading={isLoading}
          onDelete={deleteTransaction}
          onSettleCredit={settleCredit}
          onOpenManualTransaction={openManualModal}
        />
      )}

      {activeScreen === 'customers' && (
        <CustomersScreen
          customers={customers}
          copy={copy}
          onOpenAddCustomer={() => setCustomerModalOpen(true)}
          onOpenManualTransaction={openManualModal}
          onSettleCredit={settleCredit}
        />
      )}

      {activeScreen === 'reports' && (
        <ReportsScreen
          copy={copy}
          transactions={transactions}
          todaySummary={todaySummary}
          weeklySummary={weeklySummary}
          monthlySummary={monthlySummary}
          overallSummary={summary}
          dailySeries={dailySeries}
          expenseBreakdown={expenseBreakdown}
        />
      )}

      {activeScreen === 'settings' && (
        <SettingsScreen
          copy={copy}
          settings={settings}
          storageMode={storageMode}
          transactions={transactions}
          onUpdateShopProfile={updateShopProfile}
          onLanguageChange={setLanguage}
          onUpdateVoicePreferences={updateVoicePreferences}
          onSwitchStorageMode={switchStorageMode}
          onLoadSampleData={handleLoadSampleData}
          onClearAllData={handleClearAllData}
        />
      )}

      <ManualEntryModal
        isOpen={manualModalState.isOpen}
        initialData={manualModalState.initialData}
        transactions={transactions}
        copy={copy}
        onClose={closeManualModal}
        onSave={(payload) =>
          addTransaction({ ...payload, language: settings.language })
        }
      />

      <AddCustomerModal
        isOpen={customerModalOpen}
        copy={copy}
        onClose={() => setCustomerModalOpen(false)}
        onSave={addCustomer}
      />
    </AppShell>
  );
}

export default App;
