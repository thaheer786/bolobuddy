import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from './App.jsx';
import { DashboardScreen } from './screens/DashboardScreen.jsx';
import { VoiceAssistantScreen } from './screens/VoiceAssistantScreen.jsx';
import { TransactionsScreen } from './screens/TransactionsScreen.jsx';
import { CustomersScreen } from './screens/CustomersScreen.jsx';
import { ReportsScreen } from './screens/ReportsScreen.jsx';
import { SettingsScreen } from './screens/SettingsScreen.jsx';
import { getCopy } from './i18n/translations.js';
import { getSampleTransactions } from './services/transactionStorage.js';
import { getSampleCustomers } from './services/customersStorage.js';
import { getDefaultSettings } from './services/settingsStorage.js';

describe('BoloBuddy Phase 2 UI smoke render', () => {
  const copy = getCopy('en-IN');
  const transactions = getSampleTransactions();
  const customers = getSampleCustomers().map((c) => ({
    ...c,
    outstandingCredit: 650,
    totalPaid: 1450,
    history: transactions.slice(0, 2),
  }));
  const settings = getDefaultSettings();

  it('renders App root cleanly', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('Good morning! Welcome to BoloBuddy.');
    expect(html).toContain('Talk to BoloBuddy');
  });

  it('renders all 6 screens without runtime errors', () => {
    const todaySummary = { sales: 3550, expenses: 850, profit: 2700, count: 4 };
    const weeklySummary = { sales: 9690, expenses: 3250, profit: 6440, count: 9 };
    const overallSummary = {
      totalSales: 9690,
      totalExpenses: 3250,
      totalCredit: 1570,
      netBalance: 6440,
      count: 9,
      creditCustomers: [],
    };
    const dailySeries = [
      { key: '1', label: 'Mon', dateLabel: '24 Nov', sales: 1000, expenses: 400 },
      { key: '2', label: 'Tue', dateLabel: '25 Nov', sales: 1500, expenses: 600 },
      { key: '3', label: 'Wed', dateLabel: '26 Nov', sales: 800, expenses: 200 },
      { key: '4', label: 'Thu', dateLabel: '27 Nov', sales: 1200, expenses: 500 },
      { key: '5', label: 'Fri', dateLabel: '28 Nov', sales: 900, expenses: 300 },
      { key: '6', label: 'Sat', dateLabel: '29 Nov', sales: 740, expenses: 400 },
      { key: '7', label: 'Sun', dateLabel: '30 Nov', sales: 3550, expenses: 850 },
    ];
    const expenseBreakdown = [
      { category: 'Wholesale Stock', amount: 1800, percentage: 55 },
      { category: 'Utilities & Bills', amount: 850, percentage: 26 },
    ];

    const dashHtml = renderToStaticMarkup(
      <DashboardScreen
        copy={copy}
        shopProfile={settings.shopProfile}
        todaySummary={todaySummary}
        overallSummary={overallSummary}
        recentTransactions={transactions.slice(0, 5)}
        onNavigate={() => {}}
        onOpenManualTransaction={() => {}}
        onOpenAddCustomer={() => {}}
      />
    );
    expect(dashHtml).toContain("Today&#x27;s Total Sales");

    const voiceHtml = renderToStaticMarkup(
      <VoiceAssistantScreen
        language="en-IN"
        onLanguageChange={() => {}}
        copy={copy}
        voicePreferences={settings.voicePreferences}
        speechRecognition={{
          isSupported: false,
          isListening: false,
          interimTranscript: '',
        }}
        speechSynthesis={{ isSupported: false, isSpeaking: false, speak: async () => {}, cancelSpeech: () => {} }}
        onSaveTransaction={async () => {}}
        onOpenManualModal={() => {}}
      />
    );
    expect(voiceHtml).toContain('Voice Assistant');

    const txHtml = renderToStaticMarkup(
      <TransactionsScreen
        transactions={transactions}
        copy={copy}
        isLoading={false}
        onDelete={() => {}}
        onSettleCredit={() => {}}
        onOpenManualTransaction={() => {}}
      />
    );
    expect(txHtml).toContain('Transaction History');

    const custHtml = renderToStaticMarkup(
      <CustomersScreen
        customers={customers}
        copy={copy}
        onOpenAddCustomer={() => {}}
        onOpenManualTransaction={() => {}}
        onSettleCredit={() => {}}
      />
    );
    expect(custHtml).toContain('Ramesh Kumar');

    const repHtml = renderToStaticMarkup(
      <ReportsScreen
        copy={copy}
        todaySummary={todaySummary}
        weeklySummary={weeklySummary}
        overallSummary={overallSummary}
        dailySeries={dailySeries}
        expenseBreakdown={expenseBreakdown}
      />
    );
    expect(repHtml).toContain('7-Day Sales vs Expenses');

    const setHtml = renderToStaticMarkup(
      <SettingsScreen
        copy={copy}
        settings={settings}
        storageMode="localstorage"
        transactions={transactions}
        onUpdateShopProfile={() => {}}
        onLanguageChange={() => {}}
        onUpdateVoicePreferences={() => {}}
        onSwitchStorageMode={() => {}}
        onLoadSampleData={async () => {}}
        onClearAllData={async () => {}}
      />
    );
    expect(setHtml).toContain('Shop Profile');
  });
});
