import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import { gateway } from '@specific-dev/framework';
import { generateText } from 'ai';
import * as schema from '../db/schema/schema.js';
import type { App } from '../index.js';

interface CreateConsultationBody {
  userId: string;
}

interface AddMessageBody {
  message: string;
}

export function register(app: App, fastify: FastifyInstance) {
  // POST /api/consultations - Create new consultation
  fastify.post('/api/consultations', {
    schema: {
      description: 'Create a new AI consultation',
      tags: ['consultations'],
      body: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
            status: { type: 'string' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Body: CreateConsultationBody }>,
    reply: FastifyReply
  ) => {
    const { userId } = request.body;
    app.logger.info({ userId }, 'Creating consultation');

    try {
      const created = await app.db
        .insert(schema.consultations)
        .values({ userId })
        .returning();

      app.logger.info({ consultationId: created[0].id, userId }, 'Consultation created successfully');
      return created[0];
    } catch (error) {
      app.logger.error({ err: error, userId }, 'Failed to create consultation');
      throw error;
    }
  });

  // GET /api/consultations/:userId/list - Get consultations for user
  fastify.get('/api/consultations/:userId/list', {
    schema: {
      description: 'Get list of consultations for a user',
      tags: ['consultations'],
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
              createdAt: { type: 'string', format: 'date-time' },
              status: { type: 'string' },
              firstMessage: { type: ['string', 'null'] },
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
    app.logger.info({ userId }, 'Getting consultations list');

    try {
      const consultations = await app.db
        .select()
        .from(schema.consultations)
        .where(eq(schema.consultations.userId, userId));

      // Enrich with first message
      const enriched = await Promise.all(
        consultations.map(async (consultation) => {
          const firstMessage = await app.db
            .select()
            .from(schema.messages)
            .where(eq(schema.messages.consultationId, consultation.id))
            .orderBy(schema.messages.timestamp)
            .limit(1);

          return {
            ...consultation,
            firstMessage: firstMessage[0]?.content || null,
          };
        })
      );

      app.logger.info({ userId, count: enriched.length }, 'Consultations retrieved successfully');
      return enriched;
    } catch (error) {
      app.logger.error({ err: error, userId }, 'Failed to get consultations');
      throw error;
    }
  });

  // GET /api/consultations/:id/messages - Get messages for consultation
  fastify.get('/api/consultations/:id/messages', {
    schema: {
      description: 'Get messages for a consultation',
      tags: ['consultations'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      response: {
        200: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              consultationId: { type: 'string', format: 'uuid' },
              role: { type: 'string' },
              content: { type: 'string' },
              timestamp: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) => {
    const { id } = request.params;
    app.logger.info({ consultationId: id }, 'Getting consultation messages');

    try {
      const messages = await app.db
        .select()
        .from(schema.messages)
        .where(eq(schema.messages.consultationId, id))
        .orderBy(schema.messages.timestamp);

      app.logger.info({ consultationId: id, count: messages.length }, 'Messages retrieved successfully');
      return messages;
    } catch (error) {
      app.logger.error({ err: error, consultationId: id }, 'Failed to get messages');
      throw error;
    }
  });

  // POST /api/consultations/:id/messages - Add message and get AI response
  fastify.post('/api/consultations/:id/messages', {
    schema: {
      description: 'Send a message to AI and get response',
      tags: ['consultations'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      body: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            consultationId: { type: 'string', format: 'uuid' },
            role: { type: 'string' },
            content: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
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
    request: FastifyRequest<{ Params: { id: string }; Body: AddMessageBody }>,
    reply: FastifyReply
  ) => {
    const { id } = request.params;
    const { message } = request.body;
    app.logger.info({ consultationId: id }, 'Adding message to consultation');

    try {
      // Check if consultation exists
      const consultation = await app.db.query.consultations.findFirst({
        where: eq(schema.consultations.id, id),
      });

      if (!consultation) {
        app.logger.warn({ consultationId: id }, 'Consultation not found');
        return reply.status(404).send({ error: 'Consultation not found' });
      }

      // Save user message
      const userMessage = await app.db
        .insert(schema.messages)
        .values({
          consultationId: id,
          role: 'user',
          content: message,
        })
        .returning();

      app.logger.info({ messageId: userMessage[0].id, consultationId: id }, 'User message saved');

      // Get farmer profile for context
      const farmerProfile = await app.db.query.farmerProfiles.findFirst({
        where: eq(schema.farmerProfiles.userId, consultation.userId),
      });

      // Build system prompt with farmer context
      let systemPrompt = 'Bạn là chuyên gia nông nghiệp AI cho nông dân Việt Nam, đặc biệt là khu vực Đồng bằng sông Cửu Long. Nhiệm vụ của bạn: 1. Phân loại vấn đề (xâm nhập mặn, sâu bệnh, dinh dưỡng đất, thời tiết, thị trường) 2. Đưa ra giải pháp cụ thể, dễ hiểu, thực tế 3. Gợi ý loại chuyên gia nếu cần tư vấn sâu hơn. Trả lời bằng tiếng Việt, ngắn gọn, dễ hiểu cho nông dân.';

      if (farmerProfile) {
        const contextParts = [];
        if (farmerProfile.province) contextParts.push(`Tỉnh: ${farmerProfile.province}`);
        if (farmerProfile.district) contextParts.push(`Huyện: ${farmerProfile.district}`);
        if (farmerProfile.soilType) contextParts.push(`Loại đất: ${farmerProfile.soilType}`);
        if (farmerProfile.salinity) contextParts.push(`Độ mặn: ${farmerProfile.salinity}`);
        if (farmerProfile.crops && Array.isArray(farmerProfile.crops)) {
          contextParts.push(`Cây trồng: ${farmerProfile.crops.join(', ')}`);
        }

        if (contextParts.length > 0) {
          systemPrompt += `\n\nThông tin nông dân: ${contextParts.join(', ')}`;
        }
      }

      // Call Gemini API
      const aiResponse = await generateText({
        model: gateway('google/gemini-2.0-flash'),
        system: systemPrompt,
        prompt: message,
      });

      // Save AI response
      const assistantMessage = await app.db
        .insert(schema.messages)
        .values({
          consultationId: id,
          role: 'assistant',
          content: aiResponse.text,
        })
        .returning();

      app.logger.info(
        { messageId: assistantMessage[0].id, consultationId: id },
        'AI response saved successfully'
      );

      return assistantMessage[0];
    } catch (error) {
      app.logger.error({ err: error, consultationId: id }, 'Failed to process message');
      throw error;
    }
  });
}
