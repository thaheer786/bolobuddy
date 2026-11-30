import { env } from './config/env.js';
import { createApp } from './app.js';
import { TransactionStore } from './services/transactionStore.js';

const store = new TransactionStore(env.dataFilePath);
const app = createApp({ store, corsOrigin: env.corsOrigin });

app.listen(env.port, () => {
  console.log(`BoloBuddy backend running on http://localhost:${env.port}`);
});
