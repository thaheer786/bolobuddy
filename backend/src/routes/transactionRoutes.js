import { Router } from 'express';
import { createTransactionController } from '../controllers/transactionController.js';

export function createTransactionRouter(store) {
  const router = Router();
  const controller = createTransactionController(store);

  router.get('/', controller.listTransactions);
  router.post('/', controller.createTransaction);
  router.post('/reset-samples', controller.resetSamples);
  router.get('/:id', controller.getTransactionById);
  router.delete('/:id', controller.deleteTransaction);

  return router;
}

export function createDashboardRouter(store) {
  const router = Router();
  const controller = createTransactionController(store);

  router.get('/', controller.getDashboard);

  return router;
}

export function createCustomerRouter(store) {
  const router = Router();
  const controller = createTransactionController(store);

  router.get('/', controller.listCustomers);
  router.get('/:id', controller.getCustomerById);

  return router;
}
