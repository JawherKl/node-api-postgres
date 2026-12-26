import chai from 'chai';
import authorizeOwnerOrAdmin from '../middleware/authorizeOwnerOrAdmin.js';

const { expect } = chai;

const makeResponse = () => ({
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
});

describe('authorizeOwnerOrAdmin', () => {
  it('allows the owner', () => {
    const req = { user: { userId: 12, role: 'user' }, params: { id: '12' } };
    const res = makeResponse();
    let nextCalled = false;

    authorizeOwnerOrAdmin()(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).to.equal(true);
  });

  it('allows admins to access another user resource', () => {
    const req = { user: { userId: 12, role: 'admin' }, params: { id: '34' } };
    const res = makeResponse();
    let nextCalled = false;

    authorizeOwnerOrAdmin()(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).to.equal(true);
  });

  it('denies access to another user resource', () => {
    const req = { user: { userId: 12, role: 'user' }, params: { id: '34' } };
    const res = makeResponse();

    authorizeOwnerOrAdmin()(req, res, () => {
      throw new Error('next should not be called');
    });

    expect(res.statusCode).to.equal(403);
    expect(res.body).to.have.property('message', 'Forbidden: Access is denied');
  });

  it('supports ownership checks using a named route parameter', () => {
    const req = { user: { userId: 12, role: 'user' }, params: { userId: '12' } };
    const res = makeResponse();
    let nextCalled = false;

    authorizeOwnerOrAdmin('userId')(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).to.equal(true);
  });

  it('rejects requests without an authenticated user', () => {
    const req = { params: { id: '12' } };
    const res = makeResponse();

    authorizeOwnerOrAdmin()(req, res, () => {
      throw new Error('next should not be called');
    });

    expect(res.statusCode).to.equal(401);
    expect(res.body).to.have.property('error', 'Unauthorized');
  });
});
