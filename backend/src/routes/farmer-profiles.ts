import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import type { App } from '../index.js';

interface CreateFarmerProfileBody {
  userId: string;
  province?: string;
  district?: string;
  area?: string;
  salinity?: string;
  soilType?: string;
  waterSource?: string;
  crops?: string[];
  productionModel?: string;
  seasonsPerYear?: number;
  avgYield?: string;
  notes?: string;
}

interface UpdateFarmerProfileBody {
  province?: string;
  district?: string;
  area?: string;
  salinity?: string;
  soilType?: string;
  waterSource?: string;
  crops?: string[];
  productionModel?: string;
  seasonsPerYear?: number;
  avgYield?: string;
  notes?: string;
}

export function register(app: App, fastify: FastifyInstance) {
  // POST /api/farmer-profiles - Create farmer profile
  fastify.post('/api/farmer-profiles', {
    schema: {
      description: 'Create a farmer profile',
      tags: ['farmer-profiles'],
      body: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string', format: 'uuid' },
          province: { type: 'string' },
          district: { type: 'string' },
          area: { type: 'string' },
          salinity: { type: 'string' },
          soilType: { type: 'string' },
          waterSource: { type: 'string' },
          crops: { type: 'array', items: { type: 'string' } },
          productionModel: { type: 'string' },
          seasonsPerYear: { type: 'integer' },
          avgYield: { type: 'string' },
          notes: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            province: { type: ['string', 'null'] },
            district: { type: ['string', 'null'] },
            area: { type: ['string', 'null'] },
            salinity: { type: ['string', 'null'] },
            soilType: { type: ['string', 'null'] },
            waterSource: { type: ['string', 'null'] },
            crops: { type: ['object', 'null'] },
            productionModel: { type: ['string', 'null'] },
            seasonsPerYear: { type: ['integer', 'null'] },
            avgYield: { type: ['string', 'null'] },
            notes: { type: ['string', 'null'] },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest<{ Body: CreateFarmerProfileBody }>,
    reply: FastifyReply
  ) => {
    const {
      userId,
      province,
      district,
      area,
      salinity,
      soilType,
      waterSource,
      crops,
      productionModel,
      seasonsPerYear,
      avgYield,
      notes,
    } = request.body;

    app.logger.info({ userId }, 'Creating farmer profile');

    try {
      const created = await app.db
        .insert(schema.farmerProfiles)
        .values({
          userId,
          province,
          district,
          area,
          salinity,
          soilType,
          waterSource,
          crops,
          productionModel,
          seasonsPerYear,
          avgYield,
          notes,
        })
        .returning();

      app.logger.info({ profileId: created[0].id, userId }, 'Farmer profile created successfully');
      return created[0];
    } catch (error) {
      app.logger.error({ err: error, userId }, 'Failed to create farmer profile');
      throw error;
    }
  });

  // GET /api/farmer-profiles/:userId - Get farmer profile
  fastify.get('/api/farmer-profiles/:userId', {
    schema: {
      description: 'Get farmer profile for a user',
      tags: ['farmer-profiles'],
      params: {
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
            province: { type: ['string', 'null'] },
            district: { type: ['string', 'null'] },
            area: { type: ['string', 'null'] },
            salinity: { type: ['string', 'null'] },
            soilType: { type: ['string', 'null'] },
            waterSource: { type: ['string', 'null'] },
            crops: { type: ['object', 'null'] },
            productionModel: { type: ['string', 'null'] },
            seasonsPerYear: { type: ['integer', 'null'] },
            avgYield: { type: ['string', 'null'] },
            notes: { type: ['string', 'null'] },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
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
    request: FastifyRequest<{ Params: { userId: string } }>,
    reply: FastifyReply
  ) => {
    const { userId } = request.params;
    app.logger.info({ userId }, 'Getting farmer profile');

    try {
      const profile = await app.db.query.farmerProfiles.findFirst({
        where: eq(schema.farmerProfiles.userId, userId),
      });

      if (!profile) {
        app.logger.warn({ userId }, 'Farmer profile not found');
        return reply.status(404).send({ error: 'Farmer profile not found' });
      }

      app.logger.info({ userId }, 'Farmer profile retrieved successfully');
      return profile;
    } catch (error) {
      app.logger.error({ err: error, userId }, 'Failed to get farmer profile');
      throw error;
    }
  });

  // PUT /api/farmer-profiles/:userId - Update farmer profile
  fastify.put('/api/farmer-profiles/:userId', {
    schema: {
      description: 'Update farmer profile',
      tags: ['farmer-profiles'],
      params: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string', format: 'uuid' },
        },
      },
      body: {
        type: 'object',
        properties: {
          province: { type: 'string' },
          district: { type: 'string' },
          area: { type: 'string' },
          salinity: { type: 'string' },
          soilType: { type: 'string' },
          waterSource: { type: 'string' },
          crops: { type: 'array', items: { type: 'string' } },
          productionModel: { type: 'string' },
          seasonsPerYear: { type: 'integer' },
          avgYield: { type: 'string' },
          notes: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            province: { type: ['string', 'null'] },
            district: { type: ['string', 'null'] },
            area: { type: ['string', 'null'] },
            salinity: { type: ['string', 'null'] },
            soilType: { type: ['string', 'null'] },
            waterSource: { type: ['string', 'null'] },
            crops: { type: ['object', 'null'] },
            productionModel: { type: ['string', 'null'] },
            seasonsPerYear: { type: ['integer', 'null'] },
            avgYield: { type: ['string', 'null'] },
            notes: { type: ['string', 'null'] },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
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
    request: FastifyRequest<{ Params: { userId: string }; Body: UpdateFarmerProfileBody }>,
    reply: FastifyReply
  ) => {
    const { userId } = request.params;
    const {
      province,
      district,
      area,
      salinity,
      soilType,
      waterSource,
      crops,
      productionModel,
      seasonsPerYear,
      avgYield,
      notes,
    } = request.body;

    app.logger.info({ userId }, 'Updating farmer profile');

    try {
      // Check if profile exists
      const profile = await app.db.query.farmerProfiles.findFirst({
        where: eq(schema.farmerProfiles.userId, userId),
      });

      if (!profile) {
        app.logger.warn({ userId }, 'Farmer profile not found');
        return reply.status(404).send({ error: 'Farmer profile not found' });
      }

      const updateData: any = { updatedAt: new Date() };
      if (province !== undefined) updateData.province = province;
      if (district !== undefined) updateData.district = district;
      if (area !== undefined) updateData.area = area;
      if (salinity !== undefined) updateData.salinity = salinity;
      if (soilType !== undefined) updateData.soilType = soilType;
      if (waterSource !== undefined) updateData.waterSource = waterSource;
      if (crops !== undefined) updateData.crops = crops;
      if (productionModel !== undefined) updateData.productionModel = productionModel;
      if (seasonsPerYear !== undefined) updateData.seasonsPerYear = seasonsPerYear;
      if (avgYield !== undefined) updateData.avgYield = avgYield;
      if (notes !== undefined) updateData.notes = notes;

      const updated = await app.db
        .update(schema.farmerProfiles)
        .set(updateData)
        .where(eq(schema.farmerProfiles.userId, userId))
        .returning();

      app.logger.info({ userId }, 'Farmer profile updated successfully');
      return updated[0];
    } catch (error) {
      app.logger.error({ err: error, userId }, 'Failed to update farmer profile');
      throw error;
    }
  });
}
