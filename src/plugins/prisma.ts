import fp from 'fastify-plugin';
import { db } from '../lib/prisma.ts';


declare module 'fastify' {
  interface FastifyInstance {
    db: typeof db;
  }
}
export const prismaPlugin = fp(async (fastify) => {
  fastify.decorate('db', db);
  fastify.addHook('onClose', async (server) => {
    await server.db.close();
  });
});