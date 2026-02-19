import { createApplication } from "@specific-dev/framework";
import * as appSchema from './db/schema/schema.js';
import * as authSchema from './db/schema/auth-schema.js';
import { eq } from 'drizzle-orm';

// Import route registration functions
import * as usersRoutes from './routes/users.js';
import * as farmerProfilesRoutes from './routes/farmer-profiles.js';
import * as expertsRoutes from './routes/experts.js';
import * as contactRequestsRoutes from './routes/contact-requests.js';
import * as consultationsRoutes from './routes/consultations.js';
import * as seedExpertsRoutes from './routes/seed-experts.js';
import * as expertAuthRoutes from './routes/expert-auth.js';

// Combine app and auth schemas
const schema = { ...appSchema, ...authSchema };

// Create application with schema for full database type support
export const app = await createApplication(schema);

// Enable authentication
app.withAuth();

// Export App type for use in route files
export type App = typeof app;

// Seed experts on startup
async function seedExperts() {
  try {
    const existingExperts = await app.db.select().from(appSchema.experts);
    if (existingExperts.length > 0) {
      app.logger.info({ count: existingExperts.length }, 'Experts already seeded');
      return;
    }

    const experts = [
      {
        name: 'Nguyễn Văn An',
        specialty: 'Xâm nhập mặn',
        location: 'An Giang',
        experienceYears: 15,
        pricePerSession: 150000,
        ratingAvg: '4.8',
        isActive: true,
      },
      {
        name: 'Trần Thị Bình',
        specialty: 'Sâu bệnh lúa',
        location: 'Cần Thơ',
        experienceYears: 12,
        pricePerSession: 120000,
        ratingAvg: '4.7',
        isActive: true,
      },
      {
        name: 'Lê Minh Cường',
        specialty: 'Dinh dưỡng đất',
        location: 'Đồng Tháp',
        experienceYears: 10,
        pricePerSession: 100000,
        ratingAvg: '4.6',
        isActive: true,
      },
      {
        name: 'Phạm Thị Dung',
        specialty: 'Thủy lợi',
        location: 'Kiên Giang',
        experienceYears: 18,
        pricePerSession: 180000,
        ratingAvg: '4.9',
        isActive: true,
      },
      {
        name: 'Võ Văn Em',
        specialty: 'Lúa-Tôm',
        location: 'Sóc Trăng',
        experienceYears: 8,
        pricePerSession: 90000,
        ratingAvg: '4.5',
        isActive: true,
      },
      {
        name: 'Hoàng Thị Phượng',
        specialty: 'Cây ăn trái',
        location: 'Long An',
        experienceYears: 14,
        pricePerSession: 130000,
        ratingAvg: '4.7',
        isActive: true,
      },
      {
        name: 'Đặng Văn Giang',
        specialty: 'Thủy lợi & mặn',
        location: 'Bến Tre',
        experienceYears: 20,
        pricePerSession: 200000,
        ratingAvg: '4.9',
        isActive: true,
      },
      {
        name: 'Bùi Thị Hoa',
        specialty: 'Bệnh cây',
        location: 'Tiền Giang',
        experienceYears: 11,
        pricePerSession: 110000,
        ratingAvg: '4.6',
        isActive: true,
      },
    ];

    await app.db.insert(appSchema.experts).values(experts);
    app.logger.info({ count: experts.length }, 'Experts seeded successfully');
  } catch (error) {
    app.logger.error({ err: error }, 'Failed to seed experts');
  }
}

// Register routes - add your route modules here
// IMPORTANT: Always use registration functions to avoid circular dependency issues
usersRoutes.register(app, app.fastify);
farmerProfilesRoutes.register(app, app.fastify);
expertsRoutes.register(app, app.fastify);
contactRequestsRoutes.register(app, app.fastify);
consultationsRoutes.register(app, app.fastify);
seedExpertsRoutes.register(app, app.fastify);
expertAuthRoutes.register(app, app.fastify);

// Seed data and start application
await seedExperts();
await app.run();
app.logger.info('Application running');
