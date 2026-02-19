
import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export async function initDatabase() {
  try {
    console.log('Initializing database...');
    db = await SQLite.openDatabaseAsync('smart_agriculture.db');
    
    // Create tables
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT,
        phone TEXT,
        name TEXT NOT NULL,
        created_at TEXT,
        last_login TEXT
      );

      CREATE TABLE IF NOT EXISTS farmer_profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        province TEXT,
        district TEXT,
        area REAL,
        salinity REAL,
        soil_type TEXT,
        water_source TEXT,
        crops TEXT,
        production_model TEXT,
        seasons_per_year INTEGER,
        avg_yield REAL,
        notes TEXT,
        created_at TEXT,
        updated_at TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS consultations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        created_at TEXT,
        status TEXT DEFAULT 'active',
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        consultation_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (consultation_id) REFERENCES consultations(id)
      );
    `);
    
    console.log('Database initialized successfully');
    return db;
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

export function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

// User operations
export async function createOrUpdateUser(name: string, email?: string, phone?: string) {
  const database = getDatabase();
  const id = Date.now().toString();
  const createdAt = new Date().toISOString();
  
  await database.runAsync(
    'INSERT OR REPLACE INTO users (id, email, phone, name, created_at, last_login) VALUES (?, ?, ?, ?, ?, ?)',
    [id, email || '', phone || '', name, createdAt, createdAt]
  );
  
  return { id, email, phone, name, created_at: createdAt };
}

export async function getUser(id: string) {
  const database = getDatabase();
  const result = await database.getFirstAsync('SELECT * FROM users WHERE id = ?', [id]);
  return result;
}

export async function getAllUsers() {
  const database = getDatabase();
  const results = await database.getAllAsync('SELECT * FROM users');
  return results;
}

// Consultation operations
export async function createConsultation(userId: string) {
  const database = getDatabase();
  const id = Date.now().toString();
  const createdAt = new Date().toISOString();
  
  await database.runAsync(
    'INSERT INTO consultations (id, user_id, created_at, status) VALUES (?, ?, ?, ?)',
    [id, userId, createdAt, 'active']
  );
  
  return { id, userId, createdAt, status: 'active' };
}

export async function getConsultations(userId: string) {
  const database = getDatabase();
  const results = await database.getAllAsync(
    'SELECT * FROM consultations WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );
  return results;
}

// Message operations
export async function saveMessage(consultationId: string, role: string, content: string) {
  const database = getDatabase();
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
  const timestamp = new Date().toISOString();
  
  await database.runAsync(
    'INSERT INTO messages (id, consultation_id, role, content, timestamp) VALUES (?, ?, ?, ?, ?)',
    [id, consultationId, role, content, timestamp]
  );
  
  return { id, consultationId, role, content, timestamp };
}

export async function getMessages(consultationId: string) {
  const database = getDatabase();
  const results = await database.getAllAsync(
    'SELECT * FROM messages WHERE consultation_id = ? ORDER BY timestamp ASC',
    [consultationId]
  );
  return results;
}

export async function getFirstMessage(consultationId: string) {
  const database = getDatabase();
  const result = await database.getFirstAsync(
    'SELECT * FROM messages WHERE consultation_id = ? ORDER BY timestamp ASC LIMIT 1',
    [consultationId]
  );
  return result;
}
