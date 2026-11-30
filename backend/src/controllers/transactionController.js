export function createTransactionController(store) {
  return {
    async listTransactions(req, res, next) {
      try {
        const transactions = await store.getAll({
          type: req.query.type,
          customerName: req.query.customerName,
          date: req.query.date,
          startDate: req.query.startDate,
          endDate: req.query.endDate,
        });
        const summary = await store.getSummary();
        res.json({ data: transactions, summary });
      } catch (err) {
        next(err);
      }
    },

    async getTransactionById(req, res, next) {
      try {
        const transaction = await store.getById(req.params.id);
        res.json({ data: transaction });
      } catch (err) {
        next(err);
      }
    },

    async createTransaction(req, res, next) {
      try {
        const created = await store.create(req.body);
        const summary = await store.getSummary();
        res.status(201).json({ data: created, summary });
      } catch (err) {
        next(err);
      }
    },

    async deleteTransaction(req, res, next) {
      try {
        const result = await store.remove(req.params.id);
        const summary = await store.getSummary();
        res.json({ data: result, summary });
      } catch (err) {
        next(err);
      }
    },

    async resetSamples(_req, res, next) {
      try {
        const transactions = await store.resetToSamples();
        const summary = await store.getSummary();
        res.json({ data: transactions, summary });
      } catch (err) {
        next(err);
      }
    },

    async getDashboard(_req, res, next) {
      try {
        const dashboard = await store.getDashboard();
        res.json({ data: dashboard });
      } catch (err) {
        next(err);
      }
    },

    async listCustomers(_req, res, next) {
      try {
        const customers = await store.getCustomers();
        res.json({ data: customers });
      } catch (err) {
        next(err);
      }
    },

    async getCustomerById(req, res, next) {
      try {
        const customer = await store.getCustomerById(req.params.id);
        res.json({ data: customer });
      } catch (err) {
        next(err);
      }
    },
  };
}
