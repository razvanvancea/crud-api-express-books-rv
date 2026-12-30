// tests/contract/provider/products.provider.pact.spec.ts

import { describe, it } from 'vitest';
import { Verifier } from '@pact-foundation/pact';

const providerBaseUrl = 'http://localhost:3001';

describe('GET books provider contract', () => {
  it('satisfies the frontend contract - get books', async () => {
    let authToken: Promise<string> | undefined;

    const getAuthToken = () => {
      authToken ??= fetch(`${providerBaseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'admin@admin.com',
          password: 'learnwithrv',
        }),
      }).then(async (response) => {
        if (!response.ok) {
          throw new Error(`Provider login failed with status ${response.status}`);
        }

        const data = await response.json();
        return data.token as string;
      });

      return authToken;
    };

    const verifier = new Verifier({
      provider: 'BooksBackend',
      providerBaseUrl,
      requestFilter: async (req, _res, next) => {
        if (req.path === '/private/books') {
          req.headers.authorization = `Bearer ${await getAuthToken()}`;
        }
        next();
      },
      // providerBaseUrl: 'https://dummyjson.com',
      pactUrls: ['tests/contract/pact/pacts/BooksFrontend-BooksBackend.json'],
    });

    await verifier.verifyProvider();
  });
});
