// tests/contract/provider/products.provider.pact.spec.ts

import { describe, it } from 'vitest';
import { Verifier } from '@pact-foundation/pact';

describe('GET books provider contract', () => {
  it('satisfies the frontend contract - get books', async () => {
    const verifier = new Verifier({
      provider: 'BooksBackend',
      providerBaseUrl: 'http://localhost:3001',
      // providerBaseUrl: 'https://dummyjson.com',
      pactUrls: ['tests/contract/pact/pacts/BooksFrontend-BooksBackend.json'],
    });

    await verifier.verifyProvider();
  });
});
