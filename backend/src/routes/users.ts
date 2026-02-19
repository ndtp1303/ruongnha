import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import type { App } from '../index.js';

interface CreateUserBody {
  email?: string;
  phone?: string;
  name: string;
}

interface UpdateUserBody {
  email?: string;
  phone?: string;
  name?: string;
}

export function register(app: App, fastify: FastifyInstance) {
  // POST /api/users - Create or update user
  fastify.post('/api/users', {
    schema: {
      description: 'Create or update a user',
      tags: ['users'],
      body: {
        type: 'object',
        required: ['name'],
        properties: {
          email: { type: 'string' },
          phone: { type: 'string' },
          name: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: ['string', 'null'] },
            phone: { type: ['string', 'null'] },
            name: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Body: CreateUserBody }>,
    reply: FastifyReply
  ) => {
    const { email, phone, name } = request.body;
    app.logger.info({ email, phone, name }, 'Creating or updating user');

    try {
      // Check if user exists by email
      let user = null;
      if (email) {
        const existing = await app.db
          .select()
          .from(schema.users)
          .where(eq(schema.users.email, email))
          .limit(1);
        user = existing[0];
      }

      if (user) {
        // Update existing user
        const updated = await app.db
          .update(schema.users)
          .set({ phone: phone || user.phone, name })
          .where(eq(schema.users.id, user.id))
          .returning();
        app.logger.info({ userId: updated[0].id }, 'User updated successfully');
        return updated[0];
      } else {
        // Create new user
        const created = await app.db
          .insert(schema.users)
          .values({ email, phone, name })
          .returning();
        app.logger.info({ userId: created[0].id }, 'User created successfully');
        return created[0];
      }
    } catch (error) {
      app.logger.error({ err: error, email, phone, name }, 'Failed to create/update user');
      throw error;
    }
  });

  // GET /api/users/:id - Get user details
  fastify.get('/api/users/:id', {
    schema: {
      description: 'Get user details by ID',
      tags: ['users'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: ['string', 'null'] },
            phone: { type: ['string', 'null'] },
            name: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            lastLogin: { type: ['string', 'null'], format: 'date-time' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) => {
    const { id } = request.params;
    app.logger.info({ userId: id }, 'Getting user details');

    try {
      const user = await app.db.query.users.findFirst({
        where: eq(schema.users.id, id),
      });

      if (!user) {
        app.logger.warn({ userId: id }, 'User not found');
        return reply.status(404).send({ error: 'User not found' });
      }

      app.logger.info({ userId: id }, 'User retrieved successfully');
      return user;
    } catch (error) {
      app.logger.error({ err: error, userId: id }, 'Failed to get user');
      throw error;
    }
  });

  // PUT /api/users/:id - Update user
  fastify.put('/api/users/:id', {
    schema: {
      description: 'Update user details',
      tags: ['users'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      body: {
        type: 'object',
        properties: {
          email: { type: 'string' },
          phone: { type: 'string' },
          name: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: ['string', 'null'] },
            phone: { type: ['string', 'null'] },
            name: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            lastLogin: { type: ['string', 'null'], format: 'date-time' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateUserBody }>,
    reply: FastifyReply
  ) => {
    const { id } = request.params;
    const { email, phone, name } = request.body;
    app.logger.info({ userId: id, email, phone, name }, 'Updating user');

    try {
      // Check if user exists
      const user = await app.db.query.users.findFirst({
        where: eq(schema.users.id, id),
      });

      if (!user) {
        app.logger.warn({ userId: id }, 'User not found');
        return reply.status(404).send({ error: 'User not found' });
      }

      const updateData: any = {};
      if (email !== undefined) updateData.email = email;
      if (phone !== undefined) updateData.phone = phone;
      if (name !== undefined) updateData.name = name;

      const updated = await app.db
        .update(schema.users)
        .set(updateData)
        .where(eq(schema.users.id, id))
        .returning();

      app.logger.info({ userId: id }, 'User updated successfully');
      return updated[0];
    } catch (error) {
      app.logger.error({ err: error, userId: id }, 'Failed to update user');
      throw error;
    }
  });
}
