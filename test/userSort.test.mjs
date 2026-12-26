import { createRequire } from 'module';
import assert from 'node:assert/strict';
import { expect } from 'chai';

const require = createRequire(import.meta.url);
const pool = require('../config/db');
const User = require('../models/user');
const userController = require('../controllers/userController');

describe('User sorting', () => {
  let originalQuery;

  beforeEach(() => {
    originalQuery = pool.query;
  });

  afterEach(() => {
    pool.query = originalQuery;
  });

  it('uses the default ordering when sort is omitted', async () => {
    let query;
    pool.query = async (sql) => {
      query = sql;
      return { rows: [] };
    };

    await User.getAll({});

    expect(query).to.include('ORDER BY id ASC');
  });

  it('uses an allowlisted column and direction', async () => {
    let query;
    pool.query = async (sql) => {
      query = sql;
      return { rows: [] };
    };

    await User.getAll({ sort: 'name DESC' });

    expect(query).to.include('ORDER BY name DESC');
  });

  it('rejects unrecognized sort expressions before querying', async () => {
    let queryCalled = false;
    pool.query = async () => {
      queryCalled = true;
      return { rows: [] };
    };

    await assert.rejects(
      User.getAll({ sort: '(SELECT CASE WHEN (1=1) THEN id ELSE email END)' }),
      { name: 'TypeError', message: 'Invalid sort parameter' },
    );
    expect(queryCalled).to.equal(false);
  });

  it('returns 400 for invalid or repeated sort parameters', async () => {
    for (const sort of ['id; SELECT pg_sleep(1)', ['id', 'email']]) {
      const response = {
        statusCode: undefined,
        body: undefined,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(body) {
          this.body = body;
          return this;
        },
      };

      await userController.getUsers({ query: { sort } }, response);

      expect(response.statusCode).to.equal(400);
      expect(response.body).to.deep.equal({ error: 'Invalid sort parameter' });
    }
  });
});
