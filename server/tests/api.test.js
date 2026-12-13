const assert = require('node:assert/strict');
const path = require('node:path');
const { after, before, test } = require('node:test');
const mongoose = require('mongoose');
const request = require('supertest');

process.env.NODE_ENV = 'test';
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
process.env.JWT_SECRET ||= 'test-only-jwt-secret';

const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Task = require('../src/models/Task');

const testRunId = `${Date.now()}-${process.pid}`;
const ownerEmail = `api-test-owner-${testRunId}@example.com`;
const viewerEmail = `api-test-viewer-${testRunId}@example.com`;
const outsiderEmail = `api-test-outsider-${testRunId}@example.com`;
const password = 'Test-password-123!';
const createdUserIds = [];
const createdProjectIds = [];
const createdTaskIds = [];

let ownerToken;
let viewerToken;
let ownerId;
let viewerId;
let projectId;
let taskId;

before(async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be set in server/.env or the environment');
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in server/.env or the environment');
  }
  await connectDB();
});

after(async () => {
  try {
    if (createdTaskIds.length) {
      await Task.deleteMany({ _id: { $in: createdTaskIds } });
    }
    if (createdProjectIds.length) {
      await Project.deleteMany({ _id: { $in: createdProjectIds } });
    }
    if (createdUserIds.length) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
  } finally {
    await mongoose.connection.close();
  }
});

test('GET /api/health returns the healthy status', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('auth flow registers, rejects duplicate email, logs in, and protects /me', async () => {
  const registration = await request(app)
    .post('/api/auth/register')
    .send({ name: 'API Test Owner', email: ownerEmail, password });

  assert.equal(registration.status, 201);
  assert.ok(registration.body.token);
  assert.equal(registration.body.user.email, ownerEmail);
  ownerToken = registration.body.token;
  ownerId = registration.body.user.id;
  createdUserIds.push(ownerId);

  const duplicate = await request(app)
    .post('/api/auth/register')
    .send({ name: 'API Test Owner', email: ownerEmail, password });
  assert.equal(duplicate.status, 409);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: ownerEmail, password });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  ownerToken = login.body.token;

  const unauthenticated = await request(app).get('/api/auth/me');
  assert.equal(unauthenticated.status, 401);
});

test('owner creates a project, adds a viewer, and project is hidden from non-members', async () => {
  const viewerRegistration = await request(app)
    .post('/api/auth/register')
    .send({ name: 'API Test Viewer', email: viewerEmail, password });
  assert.equal(viewerRegistration.status, 201);
  viewerId = viewerRegistration.body.user.id;
  viewerToken = viewerRegistration.body.token;
  createdUserIds.push(viewerId);

  const outsiderRegistration = await request(app)
    .post('/api/auth/register')
    .send({ name: 'API Test Outsider', email: outsiderEmail, password });
  assert.equal(outsiderRegistration.status, 201);
  const outsiderToken = outsiderRegistration.body.token;
  createdUserIds.push(outsiderRegistration.body.user.id);

  const creation = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: `API Test Project ${testRunId}` });
  assert.equal(creation.status, 201);
  projectId = creation.body.project._id;
  createdProjectIds.push(projectId);

  const addViewer = await request(app)
    .post(`/api/projects/${projectId}/members`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ email: viewerEmail, role: 'viewer' });
  assert.equal(addViewer.status, 201);
  assert.ok(
    addViewer.body.project.members.some(
      (member) => member.user._id === viewerId && member.role === 'viewer'
    )
  );

  const hiddenProject = await request(app)
    .get(`/api/projects/${projectId}`)
    .set('Authorization', `Bearer ${outsiderToken}`);
  assert.equal(hiddenProject.status, 404);
});

test('viewer cannot create tasks; owner can; promoted member cannot delete owner task', async () => {
  const viewerTask = await request(app)
    .post(`/api/projects/${projectId}/tasks`)
    .set('Authorization', `Bearer ${viewerToken}`)
    .send({ title: 'Viewer must not create this task' });
  assert.equal(viewerTask.status, 403);

  const creation = await request(app)
    .post(`/api/projects/${projectId}/tasks`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ title: 'Owner task for RBAC test' });
  assert.equal(creation.status, 201);
  taskId = creation.body.task._id;
  createdTaskIds.push(taskId);

  const promotion = await request(app)
    .patch(`/api/projects/${projectId}/members/${viewerId}`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ role: 'member' });
  assert.equal(promotion.status, 200);

  const memberDelete = await request(app)
    .delete(`/api/tasks/${taskId}`)
    .set('Authorization', `Bearer ${viewerToken}`);
  assert.equal(memberDelete.status, 403);
});
