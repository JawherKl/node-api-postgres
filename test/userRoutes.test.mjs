import chai from 'chai';
import chaiHttp from 'chai-http';
import request from 'supertest';
import app from '../index.js';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
chai.use(chaiHttp);
const { expect } = chai;

describe('User API', () => {
  let token; // Store the authentication token
  let server;
  let userId;
  let isAdmin;
  let userName;
  let userEmail;

  // Start server before tests and login to get token
  before(async () => {
    // Start the app server
    server = app.listen(3000, () => {
      console.log('Test server started');
    });

    const res = await request(app)
      .post('/login')
      .send({ email: 'alaa@gmail.com', password: 'alaapass' });
      
    token = res.body.token; // Adjust depending on your login response
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    userId = payload.userId;
    isAdmin = payload.role === 'admin';
    userName = payload.name;
    userEmail = payload.email;
  });

  describe('GET /users', () => {
    it('should return a list of users with a valid token', async () => {
      const res = await request(app)
        .get('/users')
        .set('Authorization', `Bearer ${token}`);
        
      expect(res.status).to.equal(isAdmin ? 200 : 403);
      if (isAdmin) {
        expect(res.body).to.be.an('array');
        for (const user of res.body) {
          expect(user).not.to.have.property('password');
          expect(user).not.to.have.property('reset_token');
          expect(user).not.to.have.property('reset_token_expires');
        }
      }
    });

    it('should return 401 without a token', async () => {
      const res = await request(app).get('/users');
      expect(res.status).to.equal(401);
      expect(res.body).to.have.property('error', 'Unauthorized');
    });
  });

  describe('GET /users/:id', () => {
    it('should return a user by ID with a valid token', async () => {
      const res = await request(app)
        .get(`/users/${userId}`)
        .set('Authorization', `Bearer ${token}`);
      
      expect(res.status).to.equal(200);
      expect(Number(res.body.id)).to.equal(Number(userId));
      expect(res.body).to.have.property('name');
      expect(res.body).to.have.property('email');
      expect(res.body).not.to.have.property('password');
      expect(res.body).not.to.have.property('reset_token');
      expect(res.body).not.to.have.property('reset_token_expires');
    });
  
    it('should deny non-admin access to another user', async function () {
      if (isAdmin) this.skip();
      const otherUserId = Number(userId) + 999999;
      const res = await request(app)
        .get(`/users/${otherUserId}`)
        .set('Authorization', `Bearer ${token}`);
      
      expect(res.status).to.equal(403);
    });
  
    it('should return 401 without a token', async () => {
      const res = await request(app)
        .get(`/users/${userId}`);
      
      expect(res.status).to.equal(401);
      expect(res.body).to.have.property('error', 'Unauthorized');
    });
  });  

  describe('POST /users', () => {
    it('should create a new user with valid data and token', async () => {
      const filePath = path.join(__dirname, 'fixtures/sample-profile-pic.jpg');

      const res = await request(app)
        .post('/users')
        .set('Authorization', `Bearer ${token}`)
        .field('name', 'John Doe')
        .field('email', 'john.doe@example.com')
        .field('password', 'password123')
        .attach('picture', filePath); // Attach a file
  
      expect(res.status).to.equal(201);
      expect(res.body).to.have.property('message', 'User added');
    });
  
    it('should return 400 for invalid user data', async () => {
      const res = await request(app)
        .post('/users')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'JD', email: 'not-an-email', password: '123' });
    
      expect(res.status).to.equal(400);
      expect(res.body).to.have.property('error').that.includes('"name" length must be at least 3 characters long');
    });
  
    it('should return 401 without a token', async () => {
      const res = await request(app)
        .post('/users')
        .send({ name: 'Jane Doe', email: 'jane.doe@example.com', password: 'password123' });
    
      expect(res.status).to.equal(401);
      expect(res.body).to.have.property('error', 'Unauthorized');
    });
  });

  describe('PUT /users/:id', () => {
    it('should update a user with valid data', async () => {
      const updatedData = { name: userName, email: userEmail, password: 'alaapass' };

      const res = await request(app)
          .put(`/users/${userId}`)
          .set('Authorization', `Bearer ${token}`)
          .send(updatedData);

      expect(res.status).to.equal(200);
      expect(res.body).to.have.property('message', `User modified with ID: ${userId}`);
      expect(res.body).to.have.property('user');
      expect(res.body.user).to.have.property('name', userName);
      expect(res.body.user).to.have.property('email', userEmail);
      
      expect(res.body.user).not.to.have.property('password');
      expect(res.body.user).not.to.have.property('reset_token');
      expect(res.body.user).not.to.have.property('reset_token_expires');
    });

    it('should return 400 for invalid user data', async () => {
        const updatedData = { name: 'JD', email: 'not-an-email', password: '123' };

        const res = await request(app)
            .put(`/users/${userId}`)
            .set('Authorization', `Bearer ${token}`)
            .send(updatedData);

        expect(res.status).to.equal(400);
        expect(res.body).to.have.property('error').that.includes('Invalid email format');
    });

    it('should deny non-admin updates to another user', async function () {
        if (isAdmin) this.skip();
        const otherUserId = Number(userId) + 999999;
        const updatedData = { name: 'Nonexistent User', email: 'nonexistent@example.com', password: 'password123' };

        const res = await request(app)
            .put(`/users/${otherUserId}`)
            .set('Authorization', `Bearer ${token}`)
            .send(updatedData);

        expect(res.status).to.equal(403);
    });

    it('should return 401 without a token', async () => {
        const updatedData = { name: 'John Doe', email: 'john.doe@example.com', password: 'password123' };

        const res = await request(app)
            .put(`/users/${userId}`)
            .send(updatedData);

        expect(res.status).to.equal(401);
        expect(res.body).to.have.property('error', 'Unauthorized');
    });
  });


  describe('DELETE /users/:id', () => {
    it('should deny non-admin deletion of another user', async function () {
      if (isAdmin) this.skip();
      const otherUserId = Number(userId) + 999999;
  
      const res = await request(app)
        .delete(`/users/${otherUserId}`)
        .set('Authorization', `Bearer ${token}`);
  
      expect(res.status).to.equal(403);
    });
  
    it('should return 401 without a token', async () => {
      const res = await request(app)
        .delete(`/users/${userId}`);
  
      expect(res.status).to.equal(401);
      expect(res.body).to.have.property('error', 'Unauthorized');
    });
  });
  
  // Close the server after tests
  after(async () => {
    if (server) {
      server.close();
    }
  });
});
