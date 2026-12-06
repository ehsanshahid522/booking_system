import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';

test('GET /api/bookings/available-slots requires barberId', async () => {
  const server = app.listen(0);

  try {
    const port = server.address().port;
    const response = await fetch(`http://127.0.0.1:${port}/api/bookings/available-slots`);

    assert.equal(response.status, 400);
  } finally {
    server.close();
  }
});

test('GET /api/barbers/earnings rejects unauthenticated access', async () => {
  const server = app.listen(0);

  try {
    const port = server.address().port;
    const response = await fetch(`http://127.0.0.1:${port}/api/barbers/earnings`);

    assert.equal(response.status, 401);
  } finally {
    server.close();
  }
});

test('Review protected endpoints reject unauthenticated access', async () => {
  const server = app.listen(0);

  try {
    const port = server.address().port;
    const [createRes, myRes, bookingRes] = await Promise.all([
      fetch(`http://127.0.0.1:${port}/api/reviews`, { method: 'POST' }),
      fetch(`http://127.0.0.1:${port}/api/reviews/my`),
      fetch(`http://127.0.0.1:${port}/api/reviews/booking/64d2c0d33e32f214ae34c123`)
    ]);

    assert.equal(createRes.status, 401);
    assert.equal(myRes.status, 401);
    assert.equal(bookingRes.status, 401);
  } finally {
    server.close();
  }
});
