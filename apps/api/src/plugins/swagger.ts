import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';

import { env } from '@/config/env.ts';

export const registerSwagger = async (app: FastifyInstance) => {
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'RADPAIR API',
        description:
          'Radiology reporting API: worklist studies, study images, report save/sign, and health.',
        version: '0.1.0'
      },
      servers: [
        {
          url: `http://${env.HOST === '0.0.0.0' ? 'localhost' : env.HOST}:${env.PORT}`,
          description: 'Local API'
        }
      ],
      tags: [
        { name: 'Health', description: 'Service health' },
        { name: 'Studies', description: 'Worklist and study metadata' },
        { name: 'Images', description: 'Study filmstrip images' },
        { name: 'Reports', description: 'Report read, save, sign, and history' }
      ]
    },
    transform: jsonSchemaTransform
  });

  await app.register(swaggerUi, {
    routePrefix: '/documentation',
    staticCSP: true,
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true
    }
  });
};
