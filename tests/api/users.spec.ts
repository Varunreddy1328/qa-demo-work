import { test, expect } from '@playwright/test';

test('GET users API', async ({ request }) => {
    const response = await request.get(
  'https://reqres.in/api/users?page=2',
  {
    headers: {
      'x-api-key': 'reqres-free-v1'
    }
  }
);
//   const response = await request.get('https://reqres.in/api/users?page=2');

 expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.data).toBeTruthy();
  expect(Array.isArray(body.data)).toBeTruthy();

  for (const user of body.data) {
    expect(user).toHaveProperty('id');
    expect(user).toHaveProperty('email');
    expect(user).toHaveProperty('first_name');
    expect(user).toHaveProperty('last_name');
  }
});

test('POST users API', async ({ request }) => {
//   const response = await request.post('https://reqres.in/api/users', {
//     data: {
//       name: 'morpheus',
//       job: 'leader',
//     },
//   });

const response = await request.post(
  'https://reqres.in/api/users',
  {
    headers: {
      'x-api-key': 'reqres-free-v1'
    },
    data: {
      name: 'morpheus',
      job: 'leader'
    }
  }
);

  expect(response.status()).toBe(201);

  const body = await response.json();

  expect(body.name).toBe('morpheus');
  expect(body.job).toBe('leader');
  expect(body).toHaveProperty('id');
  expect(body).toHaveProperty('createdAt');

});

