import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  DEFAULT_ATTENDANCE,
  DEFAULT_CLASS_CONFIG,
  DEFAULT_SCORES,
  DEFAULT_STUDENTS,
} from './src/data/defaultData.ts';
import type {
  AttendanceBook,
  AuthUser,
  ClassroomRecord,
  SchoolRecord,
  ScoreBook,
  Student,
  UserRole,
} from './src/types/classroom.ts';

dotenv.config();

interface StoredUser extends AuthUser {
  passwordHash: string;
}

interface DatabaseState {
  users: StoredUser[];
  schools: SchoolRecord[];
  classrooms: ClassroomRecord[];
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'classroom-db.json');

const REDIS_REST_URL = (
  process.env.SCHOOL_DB_KV_REST_API_URL ||
  process.env.KV_REST_API_URL ||
  process.env.UPSTASH_REDIS_REST_URL ||
  ''
).trim();

const REDIS_REST_TOKEN = (
  process.env.SCHOOL_DB_KV_REST_API_TOKEN ||
  process.env.KV_REST_API_TOKEN ||
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  ''
).trim();

const REDIS_KEY = 'classroom_db';

// Session signing secret: uses env var when provided, otherwise derived from Redis token or random key
const SESSION_SECRET: string =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length > 0
    ? process.env.SESSION_SECRET.trim()
    : REDIS_REST_TOKEN
      ? crypto.createHash('sha256').update(`session:${REDIS_REST_TOKEN}`).digest('hex')
      : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(user: AuthUser): string {
  const payload = {
    sub: user.id,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function verifyToken(token: string): { sub: string; role: UserRole; exp: number } | null {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (!constantTimeEquals(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      sub?: unknown;
      role?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.role !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return {
      sub: parsed.sub,
      role: parsed.role as UserRole,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    schoolId: user.schoolId,
    classroomId: user.classroomId,
    createdAt: user.createdAt,
  };
}

function createInitialSampleData(): {
  schools: SchoolRecord[];
  classrooms: ClassroomRecord[];
} {
  const now = new Date().toISOString();
  const sampleSchoolId = 'school-watbo';
  const sampleClassroomId = 'class-4a';

  const school: SchoolRecord = {
    id: sampleSchoolId,
    schoolName: DEFAULT_CLASS_CONFIG.schoolName,
    village: DEFAULT_CLASS_CONFIG.village,
    commune: DEFAULT_CLASS_CONFIG.commune,
    district: DEFAULT_CLASS_CONFIG.district,
    province: DEFAULT_CLASS_CONFIG.province,
    createdAt: now,
  };

  const classroom: ClassroomRecord = {
    id: sampleClassroomId,
    schoolId: sampleSchoolId,
    gradeLevel: DEFAULT_CLASS_CONFIG.gradeLevel,
    academicYear: DEFAULT_CLASS_CONFIG.academicYear,
    referenceYearForAge: DEFAULT_CLASS_CONFIG.referenceYearForAge,
    teacherName: DEFAULT_CLASS_CONFIG.teacherName,
    students: DEFAULT_STUDENTS,
    scores: DEFAULT_SCORES,
    attendance: DEFAULT_ATTENDANCE,
    createdAt: now,
  };

  return { schools: [school], classrooms: [classroom] };
}

async function redisCommand(command: unknown[]): Promise<unknown> {
  const res = await fetch(REDIS_REST_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REDIS_REST_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Redis error ${res.status}: ${text}`);
  }
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) {
    throw new Error(data.error);
  }
  return data.result ?? null;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeDbSync(db: DatabaseState): void {
  ensureDataDir();
  const tmpFile = path.resolve(DATA_DIR, `classroom-db.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

async function writeDb(db: DatabaseState): Promise<void> {
  if (REDIS_REST_URL && REDIS_REST_TOKEN) {
    await redisCommand(['SET', REDIS_KEY, JSON.stringify(db)]);
    return;
  }
  writeDbSync(db);
}

async function readDb(): Promise<DatabaseState> {
  if (REDIS_REST_URL && REDIS_REST_TOKEN) {
    const raw = await redisCommand(['GET', REDIS_KEY]);
    if (typeof raw === 'string' && raw.length > 0) {
      try {
        const parsed = JSON.parse(raw) as Partial<DatabaseState>;
        return {
          users: Array.isArray(parsed.users) ? parsed.users : [],
          schools: Array.isArray(parsed.schools) ? parsed.schools : [],
          classrooms: Array.isArray(parsed.classrooms) ? parsed.classrooms : [],
        };
      } catch {
        // Initialize fresh sample data if existing data is malformed
      }
    }
    const initial = createInitialSampleData();
    const emptyDb: DatabaseState = {
      users: [],
      schools: initial.schools,
      classrooms: initial.classrooms,
    };
    await writeDb(emptyDb);
    return emptyDb;
  }

  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialSampleData();
    const emptyDb: DatabaseState = {
      users: [],
      schools: initial.schools,
      classrooms: initial.classrooms,
    };
    writeDbSync(emptyDb);
    return emptyDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      schools: Array.isArray(parsed.schools) ? parsed.schools : [],
      classrooms: Array.isArray(parsed.classrooms) ? parsed.classrooms : [],
    };
  } catch {
    const initial = createInitialSampleData();
    return {
      users: [],
      schools: initial.schools,
      classrooms: initial.classrooms,
    };
  }
}

let writeQueue: Promise<void> = Promise.resolve();
function mutateDb<T>(fn: (db: DatabaseState) => T): Promise<T> {
  const next = writeQueue.then(async () => {
    const db = await readDb();
    const result = fn(db);
    await writeDb(db);
    return result;
  });
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function sanitizeString(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9._-]{3,40}$/.test(username);
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'សូមចូលប្រើប្រាស់គណនីជាមុនសិន' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'សម័យប្រើប្រាស់បានផុតកំណត់ សូមចូលម្តងទៀត' });
    return;
  }
  try {
    const db = await readDb();
    const user = db.users.find((u) => u.id === verified.sub);
    if (!user) {
      res.status(401).json({ error: 'គណនីមិនត្រូវបានរកឃើញទេ' });
      return;
    }
    req.authUser = toPublicUser(user);
    next();
  } catch {
    res.status(500).json({ error: 'មានបញ្ហាក្នុងការទាក់ទងទៅកាន់ម៉ាស៊ីនមេ' });
  }
}

function canAccessSchool(user: AuthUser, schoolId: string): boolean {
  if (user.role === 'super_admin') return true;
  return user.schoolId === schoolId;
}

function canManageSchool(user: AuthUser, schoolId: string): boolean {
  if (user.role === 'super_admin') return true;
  if (user.role === 'school_admin' && user.schoolId === schoolId) return true;
  return false;
}

function canAccessClassroom(user: AuthUser, classroom: ClassroomRecord): boolean {
  if (user.role === 'super_admin') return true;
  if (user.role === 'school_admin' && user.schoolId === classroom.schoolId) return true;
  if (user.role === 'classroom_teacher' && user.classroomId === classroom.id) return true;
  return false;
}

const app = express();
app.use(express.json({ limit: '5mb' }));

// Check whether initial Super Admin setup is needed
app.get('/api/auth/status', async (_req: Request, res: Response) => {
  try {
    const db = await readDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const hasSuperAdmin = db.users.some((u) => u.role === 'super_admin');
    res.json({
      needsSetup: !hasSuperAdmin && envPasscode.length === 0,
      envAdminConfigured: envPasscode.length > 0,
    });
  } catch {
    res.status(500).json({ error: 'មានបញ្ហាក្នុងការទាក់ទងទៅកាន់ម៉ាស៊ីនមេ' });
  }
});

// One-time bootstrap route for the first Super Admin account
app.post('/api/auth/setup-admin', async (req: Request, res: Response) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    res.status(403).json({
      error: 'គណនីអ្នកគ្រប់គ្រងត្រូវបានកំណត់រួចហើយតាមរយៈអថេរបរិស្ថាន',
    });
    return;
  }

  const username = sanitizeString(req.body?.username || 'admin', 40).toLowerCase();
  const displayName = sanitizeString(
    req.body?.displayName || 'អ្នកគ្រប់គ្រងប្រព័ន្ធ',
    100
  );
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidUsername(username)) {
    res.status(400).json({
      error: 'ឈ្មោះគណនីត្រូវមាន ៣ ដល់ ៤០ តួអក្សរ (អក្សរឡាតាំង លេខ . _ -)',
    });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({
      error: 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ',
    });
    return;
  }

  try {
    const created = await mutateDb((db) => {
      if (db.users.some((u) => u.role === 'super_admin')) {
        return null;
      }
      if (db.schools.length === 0) {
        const initial = createInitialSampleData();
        db.schools = initial.schools;
        db.classrooms = initial.classrooms;
      }
      const adminUser: StoredUser = {
        id: `usr-${crypto.randomUUID()}`,
        username,
        displayName: displayName || 'អ្នកគ្រប់គ្រងប្រព័ន្ធ',
        role: 'super_admin',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      db.users.push(adminUser);
      return toPublicUser(adminUser);
    });

    if (!created) {
      res.status(409).json({ error: 'គណនីអ្នកគ្រប់គ្រងប្រព័ន្ធមានរួចហើយ' });
      return;
    }

    const token = signToken(created);
    res.status(201).json({ token, user: created });
  } catch {
    res.status(500).json({ error: 'មានបញ្ហាក្នុងការបង្កើតគណនីអ្នកគ្រប់គ្រង' });
  }
});

// Login for Super Admin, School Admin, and Classroom Teacher
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const username = sanitizeString(req.body?.username, 40).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || !password) {
    res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះគណនី និងពាក្យសម្ងាត់' });
    return;
  }

  try {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (username === 'admin' && envPasscode.length > 0) {
      if (!constantTimeEquals(password, envPasscode)) {
        res.status(401).json({ error: 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ' });
        return;
      }
      const adminUser = await mutateDb((db) => {
        let existing = db.users.find(
          (u) => u.role === 'super_admin' && u.username.toLowerCase() === 'admin'
        );
        if (!existing) {
          existing = {
            id: `usr-${crypto.randomUUID()}`,
            username: 'admin',
            displayName: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ',
            role: 'super_admin',
            passwordHash: hashPassword(envPasscode),
            createdAt: new Date().toISOString(),
          };
          db.users.push(existing);
        }
        return toPublicUser(existing);
      });
      const token = signToken(adminUser);
      res.json({ token, user: adminUser });
      return;
    }

    const db = await readDb();
    const user = db.users.find((u) => u.username.toLowerCase() === username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ' });
      return;
    }

    const publicUser = toPublicUser(user);
    const token = signToken(publicUser);
    res.json({ token, user: publicUser });
  } catch {
    res.status(500).json({ error: 'មានបញ្ហាក្នុងការទាក់ទងទៅកាន់ម៉ាស៊ីនមេ' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

// Bootstrap workspace data scoped strictly to the authenticated user's role & tenant
app.get('/api/bootstrap', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const db = await readDb();

    const schools = db.schools.filter((s) => canAccessSchool(user, s.id));
    const classrooms = db.classrooms.filter((c) => canAccessClassroom(user, c));

    let accounts: AuthUser[] = [];
    if (user.role === 'super_admin') {
      accounts = db.users.map(toPublicUser);
    } else if (user.role === 'school_admin' && user.schoolId) {
      accounts = db.users
        .filter(
          (u) =>
            u.schoolId === user.schoolId &&
            (u.role === 'school_admin' || u.role === 'classroom_teacher')
        )
        .map(toPublicUser);
    }

    res.json({ user, schools, classrooms, accounts });
  } catch {
    res.status(500).json({ error: 'មានបញ្ហាក្នុងការទាញយកទិន្នន័យ' });
  }
});

// Create School (Super Admin only)
app.post('/api/schools', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const user = req.authUser!;
  if (user.role !== 'super_admin') {
    res.status(403).json({ error: 'មានតែអ្នកគ្រប់គ្រងប្រព័ន្ធប៉ុណ្ណោះដែលអាចបង្កើតសាលារៀនថ្មីបាន' });
    return;
  }

  const schoolName = sanitizeString(req.body?.schoolName, 160);
  const village = sanitizeString(req.body?.village, 120);
  const commune = sanitizeString(req.body?.commune, 120);
  const district = sanitizeString(req.body?.district, 120);
  const province = sanitizeString(req.body?.province, 120);

  if (!schoolName) {
    res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះសាលារៀន' });
    return;
  }

  const newSchool: SchoolRecord = {
    id: `sch-${crypto.randomUUID().slice(0, 8)}`,
    schoolName,
    village,
    commune,
    district,
    province,
    createdAt: new Date().toISOString(),
  };

  try {
    await mutateDb((db) => {
      db.schools.push(newSchool);
    });
    res.status(201).json({ school: newSchool });
  } catch {
    res.status(500).json({ error: 'មានបញ្ហាក្នុងការបង្កើតសាលារៀន' });
  }
});

// Update School
app.put(
  '/api/schools/:schoolId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const schoolId = sanitizeString(req.params.schoolId, 64);

    if (!canManageSchool(user, schoolId)) {
      res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិកែប្រែព័ត៌មានសាលារៀននេះទេ' });
      return;
    }

    const schoolName = sanitizeString(req.body?.schoolName, 160);
    const village = sanitizeString(req.body?.village, 120);
    const commune = sanitizeString(req.body?.commune, 120);
    const district = sanitizeString(req.body?.district, 120);
    const province = sanitizeString(req.body?.province, 120);

    if (!schoolName) {
      res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះសាលារៀន' });
      return;
    }

    try {
      const updated = await mutateDb((db) => {
        const target = db.schools.find((s) => s.id === schoolId);
        if (!target) return null;
        target.schoolName = schoolName;
        target.village = village;
        target.commune = commune;
        target.district = district;
        target.province = province;
        return target;
      });

      if (!updated) {
        res.status(404).json({ error: 'រកមិនឃើញសាលារៀននេះទេ' });
        return;
      }

      res.json({ school: updated });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការកែប្រែសាលារៀន' });
    }
  }
);

// Delete School (Super Admin only)
app.delete(
  '/api/schools/:schoolId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    if (user.role !== 'super_admin') {
      res.status(403).json({ error: 'មានតែអ្នកគ្រប់គ្រងប្រព័ន្ធប៉ុណ្ណោះដែលអាចលុបសាលារៀនបាន' });
      return;
    }

    const schoolId = sanitizeString(req.params.schoolId, 64);
    try {
      const removed = await mutateDb((db) => {
        const exists = db.schools.some((s) => s.id === schoolId);
        if (!exists) return false;
        db.schools = db.schools.filter((s) => s.id !== schoolId);
        db.classrooms = db.classrooms.filter((c) => c.schoolId !== schoolId);
        db.users = db.users.filter((u) => u.schoolId !== schoolId);
        return true;
      });

      if (!removed) {
        res.status(404).json({ error: 'រកមិនឃើញសាលារៀននេះទេ' });
        return;
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការលុបសាលារៀន' });
    }
  }
);

// Create Classroom inside a School
app.post(
  '/api/schools/:schoolId/classrooms',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const schoolId = sanitizeString(req.params.schoolId, 64);

    if (!canManageSchool(user, schoolId)) {
      res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិបង្កើតថ្នាក់រៀនក្នុងសាលានេះទេ' });
      return;
    }

    const gradeLevel = sanitizeString(req.body?.gradeLevel, 80);
    const academicYear = sanitizeString(req.body?.academicYear || '២០២៥ - ២០២៦', 60);
    const teacherName = sanitizeString(req.body?.teacherName, 120);
    const refYearRaw = Number(req.body?.referenceYearForAge);
    const referenceYearForAge =
      Number.isInteger(refYearRaw) && refYearRaw >= 2020 && refYearRaw <= 2040
        ? refYearRaw
        : 2026;

    if (!gradeLevel) {
      res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះ ឬកម្រិតថ្នាក់រៀន' });
      return;
    }

    try {
      const created = await mutateDb((db) => {
        const schoolExists = db.schools.some((s) => s.id === schoolId);
        if (!schoolExists) return null;

        const classroom: ClassroomRecord = {
          id: `cls-${crypto.randomUUID().slice(0, 8)}`,
          schoolId,
          gradeLevel,
          academicYear: academicYear || '២០២៥ - ២០២៦',
          referenceYearForAge,
          teacherName: teacherName || 'គ្រូបន្ទុកថ្នាក់',
          students: [],
          scores: {},
          attendance: {},
          createdAt: new Date().toISOString(),
        };
        db.classrooms.push(classroom);
        return classroom;
      });

      if (!created) {
        res.status(404).json({ error: 'រកមិនឃើញសាលារៀននេះទេ' });
        return;
      }

      res.status(201).json({ classroom: created });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការបង្កើតថ្នាក់រៀន' });
    }
  }
);

// Update Classroom metadata
app.put(
  '/api/classrooms/:classroomId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const classroomId = sanitizeString(req.params.classroomId, 64);

    const gradeLevel = sanitizeString(req.body?.gradeLevel, 80);
    const academicYear = sanitizeString(req.body?.academicYear, 60);
    const teacherName = sanitizeString(req.body?.teacherName, 120);
    const refYearRaw = Number(req.body?.referenceYearForAge);
    const referenceYearForAge =
      Number.isInteger(refYearRaw) && refYearRaw >= 2020 && refYearRaw <= 2040
        ? refYearRaw
        : 2026;

    if (!gradeLevel) {
      res.status(400).json({ error: 'សូមបញ្ចូលកម្រិតថ្នាក់រៀន' });
      return;
    }

    try {
      const result = await mutateDb((db) => {
        const target = db.classrooms.find((c) => c.id === classroomId);
        if (!target) return { status: 404 as const };
        if (!canAccessClassroom(user, target)) return { status: 403 as const };

        target.gradeLevel = gradeLevel;
        target.academicYear = academicYear || target.academicYear;
        target.teacherName = teacherName || target.teacherName;
        target.referenceYearForAge = referenceYearForAge;
        return { status: 200 as const, classroom: target };
      });

      if (result.status === 404) {
        res.status(404).json({ error: 'រកមិនឃើញថ្នាក់រៀននេះទេ' });
        return;
      }
      if (result.status === 403) {
        res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិកែប្រែថ្នាក់រៀននេះទេ' });
        return;
      }

      res.json({ classroom: result.classroom });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការកែប្រែថ្នាក់រៀន' });
    }
  }
);

// Save Classroom Data (students, scores, attendance)
app.put(
  '/api/classrooms/:classroomId/data',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const classroomId = sanitizeString(req.params.classroomId, 64);

    const { students, scores, attendance } = req.body as {
      students?: unknown;
      scores?: unknown;
      attendance?: unknown;
    };

    if (
      (students !== undefined && !Array.isArray(students)) ||
      (scores !== undefined && (typeof scores !== 'object' || scores === null || Array.isArray(scores))) ||
      (attendance !== undefined &&
        (typeof attendance !== 'object' || attendance === null || Array.isArray(attendance)))
    ) {
      res.status(400).json({ error: 'ទម្រង់ទិន្នន័យថ្នាក់រៀនមិនត្រឹមត្រូវទេ' });
      return;
    }

    try {
      const result = await mutateDb((db) => {
        const target = db.classrooms.find((c) => c.id === classroomId);
        if (!target) return { status: 404 as const };
        if (!canAccessClassroom(user, target)) return { status: 403 as const };

        if (Array.isArray(students)) {
          target.students = students as Student[];
        }
        if (scores && typeof scores === 'object') {
          target.scores = scores as ScoreBook;
        }
        if (attendance && typeof attendance === 'object') {
          target.attendance = attendance as AttendanceBook;
        }
        return { status: 200 as const, classroom: target };
      });

      if (result.status === 404) {
        res.status(404).json({ error: 'រកមិនឃើញថ្នាក់រៀននេះទេ' });
        return;
      }
      if (result.status === 403) {
        res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិកែប្រែទិន្នន័យថ្នាក់រៀននេះទេ' });
        return;
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការរក្សាទុកទិន្នន័យថ្នាក់រៀន' });
    }
  }
);

// Delete Classroom
app.delete(
  '/api/classrooms/:classroomId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const classroomId = sanitizeString(req.params.classroomId, 64);

    try {
      const result = await mutateDb((db) => {
        const target = db.classrooms.find((c) => c.id === classroomId);
        if (!target) return { status: 404 as const };
        if (!canManageSchool(user, target.schoolId)) return { status: 403 as const };

        db.classrooms = db.classrooms.filter((c) => c.id !== classroomId);
        db.users = db.users.filter((u) => u.classroomId !== classroomId);
        return { status: 200 as const };
      });

      if (result.status === 404) {
        res.status(404).json({ error: 'រកមិនឃើញថ្នាក់រៀននេះទេ' });
        return;
      }
      if (result.status === 403) {
        res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិលុបថ្នាក់រៀននេះទេ' });
        return;
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការលុបថ្នាក់រៀន' });
    }
  }
);

// Create School Account or Classroom Account
app.post('/api/accounts', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const actor = req.authUser!;
  if (actor.role !== 'super_admin' && actor.role !== 'school_admin') {
    res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិបង្កើតគណនីទេ' });
    return;
  }

  const username = sanitizeString(req.body?.username, 40).toLowerCase();
  const displayName = sanitizeString(req.body?.displayName, 120);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const role = req.body?.role as UserRole;
  const schoolId = sanitizeString(req.body?.schoolId, 64);
  const classroomId = sanitizeString(req.body?.classroomId, 64);

  if (!isValidUsername(username)) {
    res.status(400).json({
      error: 'ឈ្មោះគណនីត្រូវមាន ៣ ដល់ ៤០ តួអក្សរ (អក្សរឡាតាំង លេខ . _ -)',
    });
    return;
  }
  if (!displayName) {
    res.status(400).json({ error: 'សូមបញ្ចូលឈ្មោះអ្នកប្រើប្រាស់' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ' });
    return;
  }
  if (role !== 'school_admin' && role !== 'classroom_teacher') {
    res.status(400).json({ error: 'ប្រភេទគណនីមិនត្រឹមត្រូវទេ' });
    return;
  }
  if (actor.role === 'school_admin') {
    if (role !== 'classroom_teacher' || schoolId !== actor.schoolId) {
      res.status(403).json({
        error: 'គណនីសាលារៀនអាចបង្កើតបានតែគណនីថ្នាក់រៀនក្នុងសាលារបស់ខ្លួនប៉ុណ្ណោះ',
      });
      return;
    }
  }

  try {
    const outcome = await mutateDb((db) => {
      if (db.users.some((u) => u.username.toLowerCase() === username)) {
        return { error: 'ឈ្មោះគណនីនេះមានរួចហើយ សូមជ្រើសរើសឈ្មោះផ្សេង', status: 409 as const };
      }

      const school = db.schools.find((s) => s.id === schoolId);
      if (!school) {
        return { error: 'សូមជ្រើសរើសសាលារៀនឱ្យបានត្រឹមត្រូវ', status: 400 as const };
      }

      if (role === 'classroom_teacher') {
        const cls = db.classrooms.find(
          (c) => c.id === classroomId && c.schoolId === schoolId
        );
        if (!cls) {
          return { error: 'សូមជ្រើសរើសថ្នាក់រៀនក្នុងសាលានេះឱ្យបានត្រឹមត្រូវ', status: 400 as const };
        }
      }

      const newUser: StoredUser = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        username,
        displayName,
        role,
        schoolId,
        classroomId: role === 'classroom_teacher' ? classroomId : undefined,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      db.users.push(newUser);
      return { status: 201 as const, account: toPublicUser(newUser) };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    res.status(201).json({ account: outcome.account });
  } catch {
    res.status(500).json({ error: 'មានបញ្ហាក្នុងការបង្កើតគណនី' });
  }
});

// Reset password for an account
app.put(
  '/api/accounts/:userId/password',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const actor = req.authUser!;
    const userId = sanitizeString(req.params.userId, 64);
    const newPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ' });
      return;
    }

    try {
      const outcome = await mutateDb((db) => {
        const target = db.users.find((u) => u.id === userId);
        if (!target) return { status: 404 as const };

        const allowed =
          actor.role === 'super_admin' ||
          actor.id === target.id ||
          (actor.role === 'school_admin' &&
            target.role === 'classroom_teacher' &&
            target.schoolId === actor.schoolId);

        if (!allowed) return { status: 403 as const };

        target.passwordHash = hashPassword(newPassword);
        return { status: 200 as const };
      });

      if (outcome.status === 404) {
        res.status(404).json({ error: 'រកមិនឃើញគណនីនេះទេ' });
        return;
      }
      if (outcome.status === 403) {
        res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិផ្លាស់ប្តូរពាក្យសម្ងាត់គណនីនេះទេ' });
        return;
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការផ្លាស់ប្តូរពាក្យសម្ងាត់' });
    }
  }
);

// Delete an account
app.delete(
  '/api/accounts/:userId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const actor = req.authUser!;
    const userId = sanitizeString(req.params.userId, 64);

    if (actor.id === userId) {
      res.status(400).json({ error: 'មិនអាចលុបគណនីដែលកំពុងប្រើប្រាស់ផ្ទាល់បានទេ' });
      return;
    }

    try {
      const outcome = await mutateDb((db) => {
        const target = db.users.find((u) => u.id === userId);
        if (!target) return { status: 404 as const };

        const allowed =
          (actor.role === 'super_admin' && target.role !== 'super_admin') ||
          (actor.role === 'school_admin' &&
            target.role === 'classroom_teacher' &&
            target.schoolId === actor.schoolId);

        if (!allowed) return { status: 403 as const };

        db.users = db.users.filter((u) => u.id !== userId);
        return { status: 200 as const };
      });

      if (outcome.status === 404) {
        res.status(404).json({ error: 'រកមិនឃើញគណនីនេះទេ' });
        return;
      }
      if (outcome.status === 403) {
        res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិលុបគណនីនេះទេ' });
        return;
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការលុបគណនី' });
    }
  }
);

// Save linked Google Sheet Master Data reference for a School
app.put(
  '/api/schools/:schoolId/master-sheet',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const actor = req.authUser!;
    const schoolId = sanitizeString(req.params.schoolId, 64);

    if (!canManageSchool(actor, schoolId)) {
      res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិភ្ជាប់ Google Sheet សម្រាប់សាលានេះទេ' });
      return;
    }

    const masterSheetId = sanitizeString(req.body?.masterSheetId, 160);
    const masterSheetTitle = sanitizeString(req.body?.masterSheetTitle, 200);

    try {
      const updated = await mutateDb((db) => {
        const school = db.schools.find((s) => s.id === schoolId);
        if (!school) return null;
        school.masterSheetId = masterSheetId || undefined;
        school.masterSheetTitle = masterSheetTitle || undefined;
        return school;
      });

      if (!updated) {
        res.status(404).json({ error: 'រកមិនឃើញសាលារៀននេះទេ' });
        return;
      }

      res.json({ school: updated });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការភ្ជាប់ Google Sheet' });
    }
  }
);

// Import Master Data pulled from Google Sheets (scoped strictly to actor role & school)
app.post(
  '/api/master-sync/import',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const actor = req.authUser!;
    if (actor.role !== 'super_admin' && actor.role !== 'school_admin') {
      res.status(403).json({ error: 'អ្នកមិនមានសិទ្ធិនាំចូល Master Data កម្រិតសាលាទេ' });
      return;
    }

    const incomingSchools = Array.isArray(req.body?.schools)
      ? (req.body.schools as Partial<SchoolRecord>[])
      : [];
    const incomingClassrooms = Array.isArray(req.body?.classrooms)
      ? (req.body.classrooms as Partial<ClassroomRecord>[])
      : [];

    try {
      const outcome = await mutateDb((db) => {
        let schoolsUpserted = 0;
        let classroomsUpserted = 0;

        // Only Super Admin can create/update multiple schools
        if (actor.role === 'super_admin') {
          for (const rawSch of incomingSchools) {
            const name = sanitizeString(rawSch.schoolName, 160);
            if (!name) continue;
            const id = sanitizeString(rawSch.id, 64) || `sch-${crypto.randomUUID().slice(0, 8)}`;
            const existing = db.schools.find((s) => s.id === id);
            if (existing) {
              existing.schoolName = name;
              existing.village = sanitizeString(rawSch.village, 120);
              existing.commune = sanitizeString(rawSch.commune, 120);
              existing.district = sanitizeString(rawSch.district, 120);
              existing.province = sanitizeString(rawSch.province, 120);
            } else {
              db.schools.push({
                id,
                schoolName: name,
                village: sanitizeString(rawSch.village, 120),
                commune: sanitizeString(rawSch.commune, 120),
                district: sanitizeString(rawSch.district, 120),
                province: sanitizeString(rawSch.province, 120),
                createdAt: new Date().toISOString(),
              });
            }
            schoolsUpserted += 1;
          }
        }

        for (const rawCls of incomingClassrooms) {
          const gradeLevel = sanitizeString(rawCls.gradeLevel, 80);
          if (!gradeLevel) continue;

          const targetSchoolId =
            actor.role === 'school_admin'
              ? actor.schoolId!
              : sanitizeString(rawCls.schoolId, 64);

          if (!targetSchoolId || !db.schools.some((s) => s.id === targetSchoolId)) {
            continue;
          }

          const id = sanitizeString(rawCls.id, 64) || `cls-${crypto.randomUUID().slice(0, 8)}`;
          const existing = db.classrooms.find((c) => c.id === id);

          if (existing) {
            if (!canManageSchool(actor, existing.schoolId)) continue;
            existing.gradeLevel = gradeLevel;
            existing.academicYear =
              sanitizeString(rawCls.academicYear, 60) || existing.academicYear;
            existing.teacherName =
              sanitizeString(rawCls.teacherName, 120) || existing.teacherName;
            if (
              typeof rawCls.referenceYearForAge === 'number' &&
              Number.isInteger(rawCls.referenceYearForAge)
            ) {
              existing.referenceYearForAge = rawCls.referenceYearForAge;
            }
            if (Array.isArray(rawCls.students)) {
              existing.students = rawCls.students as Student[];
            }
            if (rawCls.scores && typeof rawCls.scores === 'object' && !Array.isArray(rawCls.scores)) {
              existing.scores = rawCls.scores as ScoreBook;
            }
            if (
              rawCls.attendance &&
              typeof rawCls.attendance === 'object' &&
              !Array.isArray(rawCls.attendance)
            ) {
              existing.attendance = rawCls.attendance as AttendanceBook;
            }
            classroomsUpserted += 1;
          } else {
            const refYear =
              typeof rawCls.referenceYearForAge === 'number' &&
              Number.isInteger(rawCls.referenceYearForAge)
                ? rawCls.referenceYearForAge
                : 2026;
            db.classrooms.push({
              id,
              schoolId: targetSchoolId,
              gradeLevel,
              academicYear: sanitizeString(rawCls.academicYear, 60) || '២០២៥ - ២០២៦',
              referenceYearForAge: refYear,
              teacherName: sanitizeString(rawCls.teacherName, 120) || 'គ្រូបន្ទុកថ្នាក់',
              students: Array.isArray(rawCls.students) ? (rawCls.students as Student[]) : [],
              scores:
                rawCls.scores && typeof rawCls.scores === 'object' && !Array.isArray(rawCls.scores)
                  ? (rawCls.scores as ScoreBook)
                  : {},
              attendance:
                rawCls.attendance &&
                typeof rawCls.attendance === 'object' &&
                !Array.isArray(rawCls.attendance)
                  ? (rawCls.attendance as AttendanceBook)
                  : {},
              createdAt: new Date().toISOString(),
            });
            classroomsUpserted += 1;
          }
        }

        return { schoolsUpserted, classroomsUpserted };
      });

      res.json({ ok: true, ...outcome });
    } catch {
      res.status(500).json({ error: 'មានបញ្ហាក្នុងការនាំចូល Master Data' });
    }
  }
);

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
