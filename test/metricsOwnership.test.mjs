import chai from 'chai';
import pool from '../config/db.js';
import Metrics from '../models/metrics.js';

const { expect } = chai;

const withQueryStub = async (run) => {
  const originalQuery = pool.query;
  const calls = [];
  pool.query = async (sql, params) => {
    calls.push({ sql, params });
    return { rows: [{ id: 21 }] };
  };

  try {
    await run(calls);
  } finally {
    pool.query = originalQuery;
  }
};

describe('metric ownership queries', () => {
  it('scopes metric updates to the requesting user', async () => {
    await withQueryStub(async (calls) => {
      await Metrics.update(21, { metricName: 'requests', metricValue: '2' }, 7);

      expect(calls[0].sql).to.include('AND user_id = $4');
      expect(calls[0].params).to.deep.equal(['requests', '2', 21, 7]);
    });
  });

  it('scopes metric deletes to the requesting user', async () => {
    await withQueryStub(async (calls) => {
      await Metrics.delete(21, 7);

      expect(calls[0].sql).to.include('AND user_id = $2');
      expect(calls[0].params).to.deep.equal([21, 7]);
    });
  });

  it('omits the owner predicate only for admins', async () => {
    await withQueryStub(async (calls) => {
      await Metrics.update(21, { metricName: 'requests', metricValue: '2' }, 7, true);
      await Metrics.delete(21, 7, true);

      expect(calls[0].sql).not.to.include('AND user_id');
      expect(calls[0].params).to.deep.equal(['requests', '2', 21]);
      expect(calls[1].sql).not.to.include('AND user_id');
      expect(calls[1].params).to.deep.equal([21]);
    });
  });
});
