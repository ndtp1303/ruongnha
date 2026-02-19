import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/schema.js';
import type { App } from '../index.js';

function generatePhoneNumber(): string {
  const lastDigits = Math.floor(Math.random() * 10000000)
    .toString()
    .padStart(7, '0');
  return `090${lastDigits}`;
}

interface SeedResponseExpert {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  bio: string;
  experienceYears: number;
  location: string;
  pricePerSession: number;
  ratingAvg: string;
  totalReviews: number;
  totalConsultations: number;
  isActive: boolean;
}

const expertsData = [
  {
    name: 'Nguyễn Văn An',
    email: 'nguyenvanan@expert.vn',
    specialty: 'Xâm nhập mặn',
    location: 'An Giang',
    experienceYears: 15,
    pricePerSession: 150000,
    ratingAvg: '4.8',
    totalReviews: 45,
    totalConsultations: 120,
    bio: 'Chuyên gia hàng đầu về xâm nhập mặn tại ĐBSCL',
  },
  {
    name: 'Trần Thị Bình',
    email: 'tranthibinh@expert.vn',
    specialty: 'Sâu bệnh lúa',
    location: 'Cần Thơ',
    experienceYears: 12,
    pricePerSession: 120000,
    ratingAvg: '4.7',
    totalReviews: 38,
    totalConsultations: 95,
    bio: 'Chuyên gia phòng trừ sâu bệnh lúa',
  },
  {
    name: 'Lê Minh Cường',
    email: 'leminhcuong@expert.vn',
    specialty: 'Dinh dưỡng đất',
    location: 'Đồng Tháp',
    experienceYears: 10,
    pricePerSession: 100000,
    ratingAvg: '4.6',
    totalReviews: 32,
    totalConsultations: 78,
    bio: 'Chuyên gia cải tạo và bồi dưỡng đất',
  },
  {
    name: 'Phạm Thị Dung',
    email: 'phamthidung@expert.vn',
    specialty: 'Thủy lợi',
    location: 'Kiên Giang',
    experienceYears: 18,
    pricePerSession: 180000,
    ratingAvg: '4.9',
    totalReviews: 52,
    totalConsultations: 145,
    bio: 'Chuyên gia hệ thống thủy lợi và tưới tiêu',
  },
  {
    name: 'Võ Văn Em',
    email: 'vovanem@expert.vn',
    specialty: 'Lúa-Tôm',
    location: 'Sóc Trăng',
    experienceYears: 8,
    pricePerSession: 90000,
    ratingAvg: '4.5',
    totalReviews: 28,
    totalConsultations: 65,
    bio: 'Chuyên gia mô hình lúa-tôm xen canh',
  },
  {
    name: 'Hoàng Thị Phượng',
    email: 'hoangthiphuong@expert.vn',
    specialty: 'Cây ăn trái',
    location: 'Long An',
    experienceYears: 14,
    pricePerSession: 130000,
    ratingAvg: '4.7',
    totalReviews: 41,
    totalConsultations: 102,
    bio: 'Chuyên gia trồng và chăm sóc cây ăn trái',
  },
  {
    name: 'Đặng Văn Giang',
    email: 'dangvangiang@expert.vn',
    specialty: 'Thủy lợi & Mặn',
    location: 'Bến Tre',
    experienceYears: 20,
    pricePerSession: 200000,
    ratingAvg: '4.9',
    totalReviews: 58,
    totalConsultations: 168,
    bio: 'Chuyên gia cao cấp về thủy lợi và xâm nhập mặn',
  },
  {
    name: 'Bùi Thị Hoa',
    email: 'buithihoa@expert.vn',
    specialty: 'Bệnh cây',
    location: 'Tiền Giang',
    experienceYears: 11,
    pricePerSession: 110000,
    ratingAvg: '4.6',
    totalReviews: 35,
    totalConsultations: 82,
    bio: 'Chuyên gia chẩn đoán và điều trị bệnh cây trồng',
  },
];

export function register(app: App, fastify: FastifyInstance) {
  fastify.post('/api/experts/seed', {
    schema: {
      description: 'Seed the database with 8 expert profiles',
      tags: ['experts'],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            count: { type: 'integer' },
            experts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  email: { type: 'string' },
                  phone: { type: 'string' },
                  specialty: { type: 'string' },
                  bio: { type: 'string' },
                  experienceYears: { type: 'integer' },
                  location: { type: 'string' },
                  pricePerSession: { type: 'integer' },
                  ratingAvg: { type: 'string' },
                  totalReviews: { type: 'integer' },
                  totalConsultations: { type: 'integer' },
                  isActive: { type: 'boolean' },
                },
              },
            },
          },
        },
      },
    },
  }, async (
    request: FastifyRequest,
    reply: FastifyReply
  ) => {
    app.logger.info('Starting expert seeding process');

    try {
      const seededExperts: SeedResponseExpert[] = [];

      for (const expertData of expertsData) {
        // Check if expert already exists by email
        const existing = await app.db.query.experts.findFirst({
          where: eq(schema.experts.email, expertData.email),
        });

        if (existing) {
          app.logger.info({ email: expertData.email }, 'Expert already exists, skipping');
          seededExperts.push({
            id: existing.id,
            name: existing.name,
            email: existing.email || '',
            phone: existing.phone || '',
            specialty: existing.specialty,
            bio: existing.bio || '',
            experienceYears: existing.experienceYears || 0,
            location: existing.location || '',
            pricePerSession: existing.pricePerSession || 0,
            ratingAvg: String(existing.ratingAvg),
            totalReviews: existing.totalReviews || 0,
            totalConsultations: existing.totalConsultations || 0,
            isActive: existing.isActive,
          });
          continue;
        }

        // Create new expert
        const phone = generatePhoneNumber();
        const created = await app.db
          .insert(schema.experts)
          .values({
            name: expertData.name,
            email: expertData.email,
            phone,
            specialty: expertData.specialty,
            bio: expertData.bio,
            experienceYears: expertData.experienceYears,
            location: expertData.location,
            pricePerSession: expertData.pricePerSession,
            ratingAvg: expertData.ratingAvg,
            totalReviews: expertData.totalReviews,
            totalConsultations: expertData.totalConsultations,
            isActive: true,
          })
          .returning();

        app.logger.info({ expertId: created[0].id, email: expertData.email }, 'Expert created successfully');
        seededExperts.push({
          id: created[0].id,
          name: created[0].name,
          email: created[0].email || '',
          phone: created[0].phone || '',
          specialty: created[0].specialty,
          bio: created[0].bio || '',
          experienceYears: created[0].experienceYears || 0,
          location: created[0].location || '',
          pricePerSession: created[0].pricePerSession || 0,
          ratingAvg: String(created[0].ratingAvg),
          totalReviews: created[0].totalReviews || 0,
          totalConsultations: created[0].totalConsultations || 0,
          isActive: created[0].isActive,
        });
      }

      app.logger.info({ count: seededExperts.length }, 'Expert seeding completed');
      return {
        success: true,
        count: seededExperts.length,
        experts: seededExperts,
      };
    } catch (error) {
      app.logger.error({ err: error }, 'Failed to seed experts');
      throw error;
    }
  });
}
