import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import type { App } from '../index.js';

interface ExpertSignUpBody {
  email: string;
  password: string;
  name?: string;
}

interface ExpertSignInBody {
  email: string;
  password: string;
}

export function register(app: App, fastify: FastifyInstance) {
  // POST /api/expert-auth/sign-up - Expert sign up
  fastify.post('/api/expert-auth/sign-up', {
    schema: {
      description: 'Sign up an expert with email and password',
      tags: ['expert-auth'],
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string' },
          password: { type: 'string' },
          name: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            token: { type: 'string' },
            user: { type: 'object' },
          },
        },
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Body: ExpertSignUpBody }>,
    reply: FastifyReply
  ) => {
    const { email, password, name } = request.body;
    app.logger.info({ email }, 'Expert sign up attempt');

    try {
      // Check if expert exists with this email
      let expert = await app.db.query.experts.findFirst({
        where: eq(schema.experts.email, email),
      });

      // If expert doesn't exist, create one automatically (MVP)
      if (!expert) {
        app.logger.info({ email, name }, 'Creating new expert account');
        const created = await app.db
          .insert(schema.experts)
          .values({
            email,
            name: name || 'Expert User',
            specialty: 'General Agriculture',
            isActive: true,
          })
          .returning();
        expert = created[0];
      }

      // Use Better Auth to sign up / create user account
      const authUrl = `http://localhost:${process.env.PORT || 3001}/api/auth/sign-up/email`;
      app.logger.info({ authUrl, email }, 'Calling Better Auth sign-up');

      const response = await fetch(authUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          name: name || expert.name,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        app.logger.error({ email, error }, 'Failed to create user account');
        return reply.status(400).send({ error: 'Failed to create user account' });
      }

      const data = await response.json() as any;
      app.logger.info({ email, userId: data.user?.id }, 'Expert signed up successfully');
      return data;
    } catch (error) {
      app.logger.error({ err: error, email }, 'Expert sign up failed');
      throw error;
    }
  });

  // POST /api/expert-auth/sign-in - Expert sign in
  fastify.post('/api/expert-auth/sign-in', {
    schema: {
      description: 'Sign in an expert with email and password',
      tags: ['expert-auth'],
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string' },
          password: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            token: { type: 'string' },
            user: { type: 'object' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Body: ExpertSignInBody }>,
    reply: FastifyReply
  ) => {
    const { email, password } = request.body;
    app.logger.info({ email }, 'Expert sign in attempt');

    try {
      // Check if expert exists
      const expert = await app.db.query.experts.findFirst({
        where: eq(schema.experts.email, email),
      });

      if (!expert) {
        app.logger.warn({ email }, 'Expert not found');
        return reply.status(401).send({ error: 'Invalid email or password' });
      }

      // Use Better Auth to sign in
      const authUrl = `http://localhost:${process.env.PORT || 3001}/api/auth/sign-in/email`;
      app.logger.info({ authUrl, email }, 'Calling Better Auth sign-in');

      const response = await fetch(authUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (!response.ok) {
        app.logger.warn({ email }, 'Invalid credentials');
        return reply.status(401).send({ error: 'Invalid email or password' });
      }

      const data = await response.json() as any;
      app.logger.info({ email, userId: data.user?.id }, 'Expert signed in successfully');
      return data;
    } catch (error) {
      app.logger.error({ err: error, email }, 'Expert sign in failed');
      throw error;
    }
  });

  // GET /api/expert-auth/me - Get current expert user
  fastify.get('/api/expert-auth/me', {
    schema: {
      description: 'Get current authenticated expert user',
      tags: ['expert-auth'],
      response: {
        200: {
          type: 'object',
          properties: {
            user: { type: 'object' },
            expert: { type: 'object' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest,
    reply: FastifyReply
  ) => {
    const requireAuth = app.requireAuth();
    const session = await requireAuth(request, reply);
    if (!session) return;

    app.logger.info({ userId: session.user.id }, 'Getting current expert user');

    try {
      // Get expert profile by email
      const expert = await app.db.query.experts.findFirst({
        where: eq(schema.experts.email, session.user.email),
      });

      return {
        user: session.user,
        expert,
      };
    } catch (error) {
      app.logger.error({ err: error, userId: session.user.id }, 'Failed to get expert profile');
      throw error;
    }
  });
}
