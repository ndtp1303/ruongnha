import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import type { App } from '../index.js';

interface CreateContactRequestBody {
  userId: string;
  expertId: string;
  subject: string;
  message: string;
  contactMethod: string;
  preferredTime?: string;
}

interface UpdateContactRequestStatusBody {
  status: 'accepted' | 'rejected' | 'completed';
}

export function register(app: App, fastify: FastifyInstance) {
  // POST /api/contact-requests - Create contact request
  fastify.post('/api/contact-requests', {
    schema: {
      description: 'Create a contact request to an expert',
      tags: ['contact-requests'],
      body: {
        type: 'object',
        required: ['userId', 'expertId', 'subject', 'message', 'contactMethod'],
        properties: {
          userId: { type: 'string', format: 'uuid' },
          expertId: { type: 'string', format: 'uuid' },
          subject: { type: 'string' },
          message: { type: 'string' },
          contactMethod: { type: 'string' },
          preferredTime: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            expertId: { type: 'string', format: 'uuid' },
            subject: { type: 'string' },
            message: { type: 'string' },
            contactMethod: { type: 'string' },
            preferredTime: { type: ['string', 'null'] },
            status: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Body: CreateContactRequestBody }>,
    reply: FastifyReply
  ) => {
    const { userId, expertId, subject, message, contactMethod, preferredTime } = request.body;
    app.logger.info({ userId, expertId, subject }, 'Creating contact request');

    try {
      const created = await app.db
        .insert(schema.contactRequests)
        .values({
          userId,
          expertId,
          subject,
          message,
          contactMethod,
          preferredTime,
        })
        .returning();

      app.logger.info({ requestId: created[0].id, userId, expertId }, 'Contact request created successfully');
      return created[0];
    } catch (error) {
      app.logger.error({ err: error, userId, expertId }, 'Failed to create contact request');
      throw error;
    }
  });

  // GET /api/contact-requests/:userId - Get contact requests for user
  fastify.get('/api/contact-requests/:userId', {
    schema: {
      description: 'Get contact requests for a user',
      tags: ['contact-requests'],
      params: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              userId: { type: 'string', format: 'uuid' },
              expertId: { type: 'string', format: 'uuid' },
              expertName: { type: 'string' },
              subject: { type: 'string' },
              message: { type: 'string' },
              contactMethod: { type: 'string' },
              preferredTime: { type: ['string', 'null'] },
              status: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Params: { userId: string } }>,
    reply: FastifyReply
  ) => {
    const { userId } = request.params;
    app.logger.info({ userId }, 'Getting contact requests for user');

    try {
      const requests = await app.db
        .select()
        .from(schema.contactRequests)
        .where(eq(schema.contactRequests.userId, userId));

      // Enrich with expert names
      const enriched = await Promise.all(
        requests.map(async (req) => {
          const expert = await app.db.query.experts.findFirst({
            where: eq(schema.experts.id, req.expertId),
          });
          return {
            ...req,
            expertName: expert?.name || '',
          };
        })
      );

      app.logger.info({ userId, count: enriched.length }, 'Contact requests retrieved successfully');
      return enriched;
    } catch (error) {
      app.logger.error({ err: error, userId }, 'Failed to get contact requests');
      throw error;
    }
  });

  // PUT /api/contact-requests/:id/status - Update contact request status
  fastify.put('/api/contact-requests/:id/status', {
    schema: {
      description: 'Update contact request status',
      tags: ['contact-requests'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      body: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['accepted', 'rejected', 'completed'] },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            expertId: { type: 'string', format: 'uuid' },
            subject: { type: 'string' },
            message: { type: 'string' },
            contactMethod: { type: 'string' },
            preferredTime: { type: ['string', 'null'] },
            status: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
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
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateContactRequestStatusBody }>,
    reply: FastifyReply
  ) => {
    const { id } = request.params;
    const { status } = request.body;
    app.logger.info({ requestId: id, status }, 'Updating contact request status');

    try {
      // Check if request exists
      const contactRequest = await app.db.query.contactRequests.findFirst({
        where: eq(schema.contactRequests.id, id),
      });

      if (!contactRequest) {
        app.logger.warn({ requestId: id }, 'Contact request not found');
        return reply.status(404).send({ error: 'Contact request not found' });
      }

      const updated = await app.db
        .update(schema.contactRequests)
        .set({ status })
        .where(eq(schema.contactRequests.id, id))
        .returning();

      app.logger.info({ requestId: id, status }, 'Contact request status updated successfully');
      return updated[0];
    } catch (error) {
      app.logger.error({ err: error, requestId: id }, 'Failed to update contact request status');
      throw error;
    }
  });
}
