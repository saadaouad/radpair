import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '@/app.ts';

describe('swagger', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeAll(async () => {
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the OpenAPI document', async () => {
    const response = await app.inject({ method: 'GET', url: '/documentation/json' });
    expect(response.statusCode).toBe(200);
    const body = response.json() as {
      openapi: string;
      info: { title: string };
      paths: Record<string, unknown>;
    };
    expect(body.openapi).toMatch(/^3\./);
    expect(body.info.title).toBe('RADPAIR API');
    expect(body.paths['/health']).toBeTruthy();
    expect(body.paths['/api/studies']).toBeTruthy();
    expect(body.paths['/api/reports/{id}']).toBeTruthy();
  });

  it('serves the Swagger UI', async () => {
    const response = await app.inject({ method: 'GET', url: '/documentation' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/html/);
  });
});
