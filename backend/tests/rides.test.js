require('dotenv').config();
const request = require('supertest');
const app = require('../src/app');
const { createUser, tokenFor, resetDb, pool } = require('./testUtils');

let customer, driver1, driver2, admin;
let customerToken, driver1Token, driver2Token, adminToken;

beforeEach(async () => {
  await resetDb();
  customer = await createUser({ name: 'Cara Customer', email: 'c@test.com', role: 'CUSTOMER' });
  driver1 = await createUser({ name: 'Drew Driver', email: 'd1@test.com', role: 'DRIVER' });
  driver2 = await createUser({ name: 'Dana Driver', email: 'd2@test.com', role: 'DRIVER' });
  admin = await createUser({ name: 'Alex Admin', email: 'a@test.com', role: 'ADMIN' });

  customerToken = tokenFor(customer);
  driver1Token = tokenFor(driver1);
  driver2Token = tokenFor(driver2);
  adminToken = tokenFor(admin);
});

afterAll(async () => {
  await pool.end();
});

function validRidePayload() {
  return {
    pickup: '123 Main St',
    destination: '456 Oak Ave',
    estimatedDistance: 10,
    requestedTime: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    notes: 'Ring the doorbell',
  };
}

describe('POST /api/rides', () => {
  test('customer can create a valid booking', async () => {
    const res = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(validRidePayload());

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('REQUESTED');
    expect(Number(res.body.data.estimated_fare)).toBe(50 + 10 * 12); // matches fareService formula
  });

  test('rejects booking with missing required fields', async () => {
    const res = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ pickup: '', destination: '', estimatedDistance: null, requestedTime: '' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects request with no auth token', async () => {
    const res = await request(app).post('/api/rides').send(validRidePayload());
    expect(res.status).toBe(401);
  });
});

describe('Ride acceptance', () => {
  async function createRide() {
    const res = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(validRidePayload());
    return res.body.data.id;
  }

  test('only a driver can accept a ride', async () => {
    const rideId = await createRide();
    const res = await request(app)
      .post(`/api/rides/${rideId}/accept`)
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.status).toBe(403);
  });

  test('two drivers cannot accept the same ride — only one succeeds', async () => {
    const rideId = await createRide();

    const [res1, res2] = await Promise.all([
      request(app).post(`/api/rides/${rideId}/accept`).set('Authorization', `Bearer ${driver1Token}`),
      request(app).post(`/api/rides/${rideId}/accept`).set('Authorization', `Bearer ${driver2Token}`),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const winner = res1.status === 200 ? res1 : res2;
    expect(['drew driver', 'dana driver']).toBeDefined(); // sanity no-op guard
    expect([driver1.id, driver2.id]).toContain(winner.body.data.driver_id);
  });
});

describe('Ride status transitions', () => {
  async function createAcceptedRide() {
    const createRes = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(validRidePayload());
    const rideId = createRes.body.data.id;

    await request(app).post(`/api/rides/${rideId}/accept`).set('Authorization', `Bearer ${driver1Token}`);
    return rideId;
  }

  test('rejects an invalid status transition (ACCEPTED -> COMPLETED)', async () => {
    const rideId = await createAcceptedRide();
    const res = await request(app)
      .patch(`/api/rides/${rideId}/status`)
      .set('Authorization', `Bearer ${driver1Token}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(400);
  });

  test('allows a valid transition through the lifecycle', async () => {
    const rideId = await createAcceptedRide();

    const step1 = await request(app)
      .patch(`/api/rides/${rideId}/status`)
      .set('Authorization', `Bearer ${driver1Token}`)
      .send({ status: 'DRIVER_ARRIVING' });
    expect(step1.status).toBe(200);

    const step2 = await request(app)
      .patch(`/api/rides/${rideId}/status`)
      .set('Authorization', `Bearer ${driver1Token}`)
      .send({ status: 'STARTED' });
    expect(step2.status).toBe(200);
  });
});

describe('Authorization boundaries', () => {
  test('a customer cannot access another customer\'s ride', async () => {
    const otherCustomer = await createUser({ name: 'Other', email: 'other@test.com', role: 'CUSTOMER' });
    const otherToken = tokenFor(otherCustomer);

    const createRes = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(validRidePayload());
    const rideId = createRes.body.data.id;

    const res = await request(app)
      .get(`/api/rides/${rideId}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });

  test('rejects invalid/expired token', async () => {
    const res = await request(app)
      .get('/api/rides')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(res.status).toBe(401);
  });
});

describe('Admin metrics', () => {
  test('completed-ride revenue is calculated correctly', async () => {
    const createRes = await request(app)
      .post('/api/rides')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(validRidePayload());
    const rideId = createRes.body.data.id;
    const expectedFare = Number(createRes.body.data.estimated_fare);

    await request(app).post(`/api/rides/${rideId}/accept`).set('Authorization', `Bearer ${driver1Token}`);
    await request(app).patch(`/api/rides/${rideId}/status`).set('Authorization', `Bearer ${driver1Token}`).send({ status: 'DRIVER_ARRIVING' });
    await request(app).patch(`/api/rides/${rideId}/status`).set('Authorization', `Bearer ${driver1Token}`).send({ status: 'STARTED' });
    await request(app).patch(`/api/rides/${rideId}/status`).set('Authorization', `Bearer ${driver1Token}`).send({ status: 'COMPLETED' });

    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Number(res.body.data.total_completed_revenue)).toBe(expectedFare);
    expect(Number(res.body.data.completed_rides)).toBe(1);
  });
});
