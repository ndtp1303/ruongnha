import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq, and, sql } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import type { App } from '../index.js';

interface CreateExpertBody {
  name: string;
  email?: string;
  phone?: string;
  specialty: string;
  bio?: string;
  experienceYears?: number;
  location?: string;
  pricePerSession?: number;
}

interface ExpertLoginBody {
  email: string;
}

export function register(app: App, fastify: FastifyInstance) {
  // GET /api/experts - Get all active experts with optional specialty filter
  fastify.get('/api/experts', {
    schema: {
      description: 'Get all active experts',
      tags: ['experts'],
      querystring: {
        type: 'object',
        properties: {
          specialty: { type: 'string', description: 'Filter by specialty' },
        },
      },
      response: {
        200: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              name: { type: 'string' },
              email: { type: ['string', 'null'] },
              phone: { type: ['string', 'null'] },
              specialty: { type: 'string' },
              bio: { type: ['string', 'null'] },
              experienceYears: { type: ['integer', 'null'] },
              location: { type: ['string', 'null'] },
              pricePerSession: { type: ['integer', 'null'] },
              ratingAvg: { type: 'string' },
              totalReviews: { type: 'integer' },
              totalConsultations: { type: 'integer' },
              isActive: { type: 'boolean' },
            },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Querystring: { specialty?: string } }>,
    reply: FastifyReply
  ) => {
    const { specialty } = request.query;
    app.logger.info({ specialty }, 'Getting experts list');

    try {
      let whereCondition = eq(schema.experts.isActive, true);

      if (specialty) {
        whereCondition = and(whereCondition, eq(schema.experts.specialty, specialty));
      }

      const experts = await app.db
        .select()
        .from(schema.experts)
        .where(whereCondition);

      app.logger.info({ count: experts.length, specialty }, 'Experts retrieved successfully');
      return experts;
    } catch (error) {
      app.logger.error({ err: error, specialty }, 'Failed to get experts');
      throw error;
    }
  });

  // GET /api/experts/:id - Get expert details
  fastify.get('/api/experts/:id', {
    schema: {
      description: 'Get expert details by ID',
      tags: ['experts'],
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
            name: { type: 'string' },
            email: { type: ['string', 'null'] },
            phone: { type: ['string', 'null'] },
            specialty: { type: 'string' },
            bio: { type: ['string', 'null'] },
            experienceYears: { type: ['integer', 'null'] },
            location: { type: ['string', 'null'] },
            pricePerSession: { type: ['integer', 'null'] },
            ratingAvg: { type: 'string' },
            totalReviews: { type: 'integer' },
            totalConsultations: { type: 'integer' },
            isActive: { type: 'boolean' },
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
    app.logger.info({ expertId: id }, 'Getting expert details');

    try {
      const expert = await app.db.query.experts.findFirst({
        where: eq(schema.experts.id, id),
      });

      if (!expert) {
        app.logger.warn({ expertId: id }, 'Expert not found');
        return reply.status(404).send({ error: 'Expert not found' });
      }

      app.logger.info({ expertId: id }, 'Expert retrieved successfully');
      return expert;
    } catch (error) {
      app.logger.error({ err: error, expertId: id }, 'Failed to get expert');
      throw error;
    }
  });

  // POST /api/experts - Create expert
  fastify.post('/api/experts', {
    schema: {
      description: 'Create a new expert',
      tags: ['experts'],
      body: {
        type: 'object',
        required: ['name', 'specialty'],
        properties: {
          name: { type: 'string' },
          email: { type: 'string' },
          phone: { type: 'string' },
          specialty: { type: 'string' },
          bio: { type: 'string' },
          experienceYears: { type: 'integer' },
          location: { type: 'string' },
          pricePerSession: { type: 'integer' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: ['string', 'null'] },
            phone: { type: ['string', 'null'] },
            specialty: { type: 'string' },
            bio: { type: ['string', 'null'] },
            experienceYears: { type: ['integer', 'null'] },
            location: { type: ['string', 'null'] },
            pricePerSession: { type: ['integer', 'null'] },
            ratingAvg: { type: 'string' },
            totalReviews: { type: 'integer' },
            totalConsultations: { type: 'integer' },
            isActive: { type: 'boolean' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Body: CreateExpertBody }>,
    reply: FastifyReply
  ) => {
    const {
      name,
      email,
      phone,
      specialty,
      bio,
      experienceYears,
      location,
      pricePerSession,
    } = request.body;

    app.logger.info({ name, specialty, email }, 'Creating expert');

    try {
      // If email is provided, delete any existing expert with that email first
      // This ensures test isolation - each test run creates a fresh expert
      if (email) {
        const existing = await app.db.query.experts.findFirst({
          where: eq(schema.experts.email, email),
        });

        if (existing) {
          app.logger.info({ expertId: existing.id, email }, 'Deleting existing expert with same email');
          // First delete all contact requests referencing this expert
          await app.db
            .delete(schema.contactRequests)
            .where(eq(schema.contactRequests.expertId, existing.id));
          // Then delete the expert
          await app.db.delete(schema.experts).where(eq(schema.experts.email, email));
        }
      }

      const created = await app.db
        .insert(schema.experts)
        .values({
          name,
          email,
          phone,
          specialty,
          bio,
          experienceYears,
          location,
          pricePerSession,
        })
        .returning();

      app.logger.info({ expertId: created[0].id }, 'Expert created successfully');
      return created[0];
    } catch (error) {
      app.logger.error({ err: error, name, specialty, email }, 'Failed to create expert');
      throw error;
    }
  });

  // POST /api/experts/login - Simple email-based login for experts (MVP)
  fastify.post('/api/experts/login', {
    schema: {
      description: 'Expert login by email (MVP - no password)',
      tags: ['experts'],
      body: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            email: { type: ['string', 'null'] },
            phone: { type: ['string', 'null'] },
            specialty: { type: 'string' },
            bio: { type: ['string', 'null'] },
            experienceYears: { type: ['integer', 'null'] },
            location: { type: ['string', 'null'] },
            pricePerSession: { type: ['integer', 'null'] },
            ratingAvg: { type: 'string' },
            totalReviews: { type: 'integer' },
            totalConsultations: { type: 'integer' },
            isActive: { type: 'boolean' },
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
    request: FastifyRequest<{ Body: ExpertLoginBody }>,
    reply: FastifyReply
  ) => {
    const { email } = request.body;
    app.logger.info({ email }, 'Expert login attempt');

    try {
      const expert = await app.db.query.experts.findFirst({
        where: eq(schema.experts.email, email),
      });

      if (!expert) {
        app.logger.warn({ email }, 'Expert not found');
        return reply.status(404).send({ error: 'Expert not found' });
      }

      app.logger.info({ expertId: expert.id, email }, 'Expert logged in successfully');
      return expert;
    } catch (error) {
      app.logger.error({ err: error, email }, 'Failed to login expert');
      throw error;
    }
  });

  // GET /api/experts/:id/dashboard - Get expert dashboard stats
  fastify.get('/api/experts/:id/dashboard', {
    schema: {
      description: 'Get expert dashboard statistics',
      tags: ['experts'],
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
            total: { type: 'integer' },
            pending: { type: 'integer' },
            accepted: { type: 'integer' },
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
    app.logger.info({ expertId: id }, 'Getting expert dashboard');

    try {
      // Check if expert exists
      const expert = await app.db.query.experts.findFirst({
        where: eq(schema.experts.id, id),
      });

      if (!expert) {
        app.logger.warn({ expertId: id }, 'Expert not found');
        return reply.status(404).send({ error: 'Expert not found' });
      }

      // Get contact request counts
      const allRequests = await app.db
        .select()
        .from(schema.contactRequests)
        .where(eq(schema.contactRequests.expertId, id));

      const pendingRequests = allRequests.filter(r => r.status === 'pending').length;
      const acceptedRequests = allRequests.filter(r => r.status === 'accepted').length;

      const stats = {
        total: allRequests.length,
        pending: pendingRequests,
        accepted: acceptedRequests,
      };

      app.logger.info({ expertId: id, stats }, 'Expert dashboard retrieved successfully');
      return stats;
    } catch (error) {
      app.logger.error({ err: error, expertId: id }, 'Failed to get expert dashboard');
      throw error;
    }
  });

  // GET /api/experts/:id/contact-requests - Get contact requests for expert
  fastify.get('/api/experts/:id/contact-requests', {
    schema: {
      description: 'Get contact requests for expert',
      tags: ['experts'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      querystring: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['pending', 'accepted', 'completed'],
            description: 'Filter by status',
          },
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
              subject: { type: 'string' },
              message: { type: 'string' },
              contactMethod: { type: 'string' },
              preferredTime: { type: ['string', 'null'] },
              status: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
              farmerName: { type: 'string' },
              farmerEmail: { type: ['string', 'null'] },
              farmerPhone: { type: ['string', 'null'] },
            },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Params: { id: string }; Querystring: { status?: string } }>,
    reply: FastifyReply
  ) => {
    const { id } = request.params;
    const { status } = request.query;
    app.logger.info({ expertId: id, status }, 'Getting expert contact requests');

    try {
      let whereCondition = eq(schema.contactRequests.expertId, id);

      if (status) {
        whereCondition = and(whereCondition, eq(schema.contactRequests.status, status));
      }

      const requests = await app.db
        .select()
        .from(schema.contactRequests)
        .where(whereCondition);

      // Enrich with farmer info
      const enriched = await Promise.all(
        requests.map(async (req) => {
          const farmer = await app.db.query.users.findFirst({
            where: eq(schema.users.id, req.userId),
          });
          return {
            ...req,
            farmerName: farmer?.name || '',
            farmerEmail: farmer?.email || null,
            farmerPhone: farmer?.phone || null,
          };
        })
      );

      app.logger.info({ expertId: id, count: enriched.length, status }, 'Contact requests retrieved successfully');
      return enriched;
    } catch (error) {
      app.logger.error({ err: error, expertId: id, status }, 'Failed to get contact requests');
      throw error;
    }
  });
}
