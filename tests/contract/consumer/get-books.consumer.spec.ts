import { describe, it, expect } from 'vitest';
import { PactV3, MatchersV3 } from '@pact-foundation/pact';

const { eachLike, integer, string } = MatchersV3;

const provider = new PactV3({
  consumer: 'BooksFrontend',
  provider: 'BooksBackend',
  dir: 'tests/contract/pact/pacts',
});

describe('Books API contract - consumer', () => {
  it('GET books - should return the expected books structure', async () => {
    const book = {
      id: integer(1),
      title: string('Book title'),
      author: string('Book author'),
    };

    await provider
      .uponReceiving('a request for books')
      .withRequest({
        method: 'GET',
        path: '/books',
      })
      .willRespondWith({
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
        body: eachLike(book, 1),
      })
      .executeTest(async (mockServer) => {
        const response = await fetch(`${mockServer.url}/books`);

        const data = await response.json();

        console.log('Pact mock response:', JSON.stringify(data, null, 2));

        expect(response.status).toBe(200);
        expect(Array.isArray(data)).toBe(true);
        expect(data.length).toBeGreaterThanOrEqual(1);
        expect(data[0]).toHaveProperty('id');
        expect(data[0]).toHaveProperty('title');
        expect(data[0]).toHaveProperty('author');
        expect(typeof data[0].id).toBe('number');
        expect(typeof data[0].title).toBe('string');
        expect(typeof data[0].author).toBe('string');
      });
  });

  it('GET healthcheck - should return the expected structure', async () => {
    const healthResponse = {
      status: string('ok'),
    };

    await provider
      .uponReceiving('a request for health')
      .withRequest({
        method: 'GET',
        path: '/health',
      })
      .willRespondWith({
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
        body: healthResponse,
      })
      .executeTest(async (mockServer) => {
        const response = await fetch(`${mockServer.url}/health`);

        const data = await response.json();

        console.log('Pact mock response:', JSON.stringify(data, null, 2));

        expect(response.status).toBe(200);
        expect(data).toHaveProperty('status');
        expect(typeof data.status).toBe('string');
      });
  });
});
