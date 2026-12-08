const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000/api/v1';
const evidenceDir = path.join(__dirname, '..', '..', 'docs', 'evidence');
const lines = [];
const failures = [];
const cacheReadings = { miss: [], hit: [] };

function log(line = '') {
  lines.push(line);
  console.log(line);
}

function assert(condition, label) {
  if (!condition) {
    failures.push(label);
    log(`FAIL  ${label}`);
    return;
  }

  log(`PASS  ${label}`);
}

async function request(method, route, options = {}) {
  const headers = {};

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const startedAt = performance.now();
  const response = await fetch(`${BASE_URL}${route}`, {
    method,
    headers,
    body:
      options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const elapsed = performance.now() - startedAt;
  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch (_error) {
    data = { raw: text };
  }

  return {
    status: response.status,
    headers: {
      xCache: response.headers.get('x-cache'),
      contentType: response.headers.get('content-type')
    },
    data,
    elapsed
  };
}

function short(value) {
  const text = JSON.stringify(value);

  if (!text) {
    return '';
  }

  return text.length > 320 ? `${text.slice(0, 317)}...` : text;
}

function record(label, result) {
  log(
    `${label} -> status=${result.status} x-cache=${result.headers.xCache || '-'} time=${result.elapsed.toFixed(2)}ms`
  );
  log(`      ${short(result.data)}`);
  log('');
}

async function main() {
  fs.mkdirSync(evidenceDir, { recursive: true });

  log('SwiftParcel API smoke test');
  log(`Base URL: ${BASE_URL}`);
  log(`Started: ${new Date().toISOString()}`);
  log('');

  const health = await request('GET', '/health');
  record('GET /health', health);
  assert(health.status === 200 && health.data.success === true, 'Health endpoint responds');

  const customerLogin = await request('POST', '/auth/login', {
    body: {
      email: 'customer@swiftparcel.test',
      password: 'Customer@123'
    }
  });
  record('POST /auth/login (customer)', customerLogin);
  assert(customerLogin.status === 200 && customerLogin.data.token, 'Seeded customer can log in');
  assert(
    customerLogin.data.customer?.role === 'customer',
    'Customer login returns customer role'
  );
  assert(
    !JSON.stringify(customerLogin.data).includes('"password"'),
    'Login response never exposes password'
  );

  const agentLogin = await request('POST', '/auth/login', {
    body: {
      email: 'agent@swiftparcel.test',
      password: 'Agent@123'
    }
  });
  record('POST /auth/login (agent)', agentLogin);
  assert(agentLogin.status === 200 && agentLogin.data.token, 'Seeded agent can log in');
  assert(agentLogin.data.role === 'agent', 'Agent login returns agent role');

  const customerToken = customerLogin.data.token;
  const agentToken = agentLogin.data.token;

  const noToken = await request('GET', '/parcels/my');
  record('GET /parcels/my without token', noToken);
  assert(noToken.status === 401, 'Protected route rejects missing token');

  const customerStatusAttempt = await request('PATCH', '/parcels/000000000000000000000000/status', {
    token: customerToken,
    body: { status: 'in-transit' }
  });
  record('PATCH /parcels/:id/status as customer', customerStatusAttempt);
  assert(customerStatusAttempt.status === 403, 'Customer is forbidden from agent status updates');

  const hubsFirst = await request('GET', '/hubs');
  record('GET /hubs (first)', hubsFirst);
  assert(hubsFirst.status === 200, 'Hub list loads');
  assert(hubsFirst.headers.xCache === 'MISS', 'First hub request is a cache MISS');
  assert(Array.isArray(hubsFirst.data.hubs) && hubsFirst.data.hubs.length >= 3, 'At least three hubs are seeded');

  const hubsSecond = await request('GET', '/hubs');
  record('GET /hubs (second)', hubsSecond);
  assert(hubsSecond.headers.xCache === 'HIT', 'Second hub request is a cache HIT');

  const operationalHub = hubsFirst.data.hubs.find((hub) => hub.isOperational);
  const closedHub = hubsFirst.data.hubs.find((hub) => !hub.isOperational);
  assert(Boolean(operationalHub), 'An operational hub exists');
  assert(Boolean(closedHub), 'A non-operational hub exists');

  const uniqueEmail = `smoke.${Date.now()}@swiftparcel.test`;
  const register = await request('POST', '/auth/register', {
    body: {
      name: 'Smoke Test Customer',
      email: uniqueEmail,
      password: 'Test@123',
      phone: '9999999999',
      role: 'agent'
    }
  });
  record('POST /auth/register (with role=agent attempt)', register);
  assert(register.status === 201, 'New customer registration succeeds');
  assert(register.data.customer?.role === 'customer', 'Registration ignores client-supplied agent role');
  assert(
    !JSON.stringify(register.data).includes('"password"'),
    'Registration response never exposes password'
  );

  const duplicateRegister = await request('POST', '/auth/register', {
    body: {
      name: 'Duplicate Customer',
      email: uniqueEmail,
      password: 'Test@123'
    }
  });
  record('POST /auth/register (duplicate email)', duplicateRegister);
  assert(duplicateRegister.status === 409, 'Duplicate email maps to 409');

  const newCustomerLogin = await request('POST', '/auth/login', {
    body: { email: uniqueEmail, password: 'Test@123' }
  });
  record('POST /auth/login (new customer)', newCustomerLogin);
  assert(newCustomerLogin.status === 200, 'New customer can log in');
  const newCustomerToken = newCustomerLogin.data.token;

  const invalidParcel = await request('POST', '/parcels', {
    token: customerToken,
    body: {
      originHubId: operationalHub._id,
      destinationCity: '',
      weightKg: 'heavy',
      serviceType: 'teleport'
    }
  });
  record('POST /parcels (invalid validation)', invalidParcel);
  assert(invalidParcel.status === 400, 'Invalid parcel body is rejected before database write');

  const closedHubAttempt = await request('POST', '/parcels', {
    token: customerToken,
    body: {
      originHubId: closedHub._id,
      destinationCity: 'Kolkata',
      weightKg: 1,
      serviceType: 'standard'
    }
  });
  record('POST /parcels (non-operational hub)', closedHubAttempt);
  assert(closedHubAttempt.status === 400, 'Non-operational origin hub is rejected');

  const booking = await request('POST', '/parcels', {
    token: customerToken,
    body: {
      originHubId: operationalHub._id,
      destinationCity: 'Mumbai',
      weightKg: 2,
      serviceType: 'express',
      charge: 1
    }
  });
  record('POST /parcels (2 kg express)', booking);
  assert(booking.status === 201, 'Parcel booking returns 201');
  assert(booking.data.parcel?.trackingId?.startsWith('SP'), 'Server generated a tracking ID');
  assert(booking.data.parcel?.charge === 135, 'Server ignored client charge and computed 2 kg express = 135');
  assert(booking.data.parcel?.status === 'booked', 'New parcel starts in booked status');

  const bookedParcel = booking.data.parcel;

  const myParcels = await request('GET', '/parcels/my', { token: customerToken });
  record('GET /parcels/my', myParcels);
  assert(myParcels.status === 200, 'Customer can list own parcels');
  assert(
    myParcels.data.parcels?.some((parcel) => parcel.trackingId === bookedParcel.trackingId),
    'New parcel appears in my parcels'
  );

  const statusMove = await request('PATCH', `/parcels/${bookedParcel._id}/status`, {
    token: agentToken,
    body: { status: 'in-transit' }
  });
  record('PATCH /parcels/:id/status booked -> in-transit', statusMove);
  assert(statusMove.status === 200, 'Agent moves parcel to the next status');
  assert(statusMove.data.parcel?.status === 'in-transit', 'Parcel status updated to in-transit');

  const skippedMove = await request('PATCH', `/parcels/${bookedParcel._id}/status`, {
    token: agentToken,
    body: { status: 'delivered' }
  });
  record('PATCH /parcels/:id/status skipped move', skippedMove);
  assert(skippedMove.status === 400, 'Skipped status transition is rejected');

  const ownerTestParcel = await request('POST', '/parcels', {
    token: customerToken,
    body: {
      originHubId: operationalHub._id,
      destinationCity: 'Jaipur',
      weightKg: 1,
      serviceType: 'standard'
    }
  });
  record('POST /parcels (owner test parcel)', ownerTestParcel);
  assert(ownerTestParcel.status === 201, 'Second parcel created for owner test');

  const ownerTestId = ownerTestParcel.data.parcel._id;

  const wrongOwnerCancel = await request('PATCH', `/parcels/${ownerTestId}/cancel`, {
    token: newCustomerToken
  });
  record('PATCH /parcels/:id/cancel as another customer', wrongOwnerCancel);
  assert(wrongOwnerCancel.status === 403, 'Cancelling another customer parcel returns 403');

  const ownerCancel = await request('PATCH', `/parcels/${ownerTestId}/cancel`, {
    token: customerToken
  });
  record('PATCH /parcels/:id/cancel as owner', ownerCancel);
  assert(ownerCancel.status === 200, 'Owner can cancel a booked parcel');
  assert(ownerCancel.data.parcel?.status === 'cancelled', 'Cancelled parcel has cancelled status');

  const cacheTestHub = operationalHub;

  for (let index = 1; index <= 3; index += 1) {
    const toggle = await request('PATCH', `/hubs/${cacheTestHub._id}`, {
      token: agentToken
    });
    assert(toggle.status === 200, `Cache invalidation toggle ${index} succeeds`);

    const miss = await request('GET', '/hubs');
    cacheReadings.miss.push(Number(miss.elapsed.toFixed(2)));
    record(`GET /hubs (measured MISS ${index})`, miss);
    assert(miss.headers.xCache === 'MISS', `Measured hub request ${index} is MISS`);
  }

  for (let index = 1; index <= 3; index += 1) {
    const hit = await request('GET', '/hubs');
    cacheReadings.hit.push(Number(hit.elapsed.toFixed(2)));
    record(`GET /hubs (measured HIT ${index})`, hit);
    assert(hit.headers.xCache === 'HIT', `Measured hub request ${index} is HIT`);
  }

  // Restore the test hub to its original state.
  await request('PATCH', `/hubs/${cacheTestHub._id}`, { token: agentToken });

  const notFound = await request('GET', '/this-route-does-not-exist');
  record('GET unknown route', notFound);
  assert(notFound.status === 404 && notFound.data.success === false, 'Unknown route returns structured 404');

  const average = (values) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

  const cacheSummary = {
    miss: cacheReadings.miss,
    hit: cacheReadings.hit,
    averageMiss: Number(average(cacheReadings.miss).toFixed(2)),
    averageHit: Number(average(cacheReadings.hit).toFixed(2))
  };

  log('Cache timing summary');
  log(`MISS readings: ${cacheSummary.miss.join(', ')} ms`);
  log(`HIT readings : ${cacheSummary.hit.join(', ')} ms`);
  log(`Average MISS : ${cacheSummary.averageMiss} ms`);
  log(`Average HIT  : ${cacheSummary.averageHit} ms`);
  log('');

  log(`Finished: ${new Date().toISOString()}`);
  log(`Result: ${failures.length === 0 ? 'ALL CHECKS PASSED' : `${failures.length} CHECK(S) FAILED`}`);

  fs.writeFileSync(path.join(evidenceDir, 'api-smoke.txt'), `${lines.join('\n')}\n`);
  fs.writeFileSync(
    path.join(evidenceDir, 'cache-timings.json'),
    `${JSON.stringify(cacheSummary, null, 2)}\n`
  );

  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
