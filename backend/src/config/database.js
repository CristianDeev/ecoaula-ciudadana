import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
const location = process.env.DATABASE_PATH || "data/ecoaula.sqlite";
if (location !== ":memory:")
  mkdirSync(dirname(resolve(location)), { recursive: true });
export const db = new DatabaseSync(location);
db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'student',createdAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS courses(id TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,category TEXT NOT NULL,level TEXT NOT NULL,duration INTEGER NOT NULL,published INTEGER NOT NULL DEFAULT 0,lessons TEXT NOT NULL,questions TEXT NOT NULL,createdAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS enrollments(userId TEXT NOT NULL REFERENCES users(id),courseId TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,completed TEXT NOT NULL DEFAULT '[]',score INTEGER,certificateId TEXT UNIQUE,completedAt TEXT,PRIMARY KEY(userId,courseId));
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES users(id),expiresAt INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS contributions(id TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES users(id),amount INTEGER NOT NULL,frequency TEXT NOT NULL,message TEXT NOT NULL,createdAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notes(userId TEXT NOT NULL REFERENCES users(id),courseId TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,body TEXT NOT NULL,PRIMARY KEY(userId,courseId));`);
db.exec(`CREATE TABLE IF NOT EXISTS profiles(userId TEXT PRIMARY KEY REFERENCES users(id),username TEXT UNIQUE COLLATE NOCASE,bio TEXT NOT NULL DEFAULT '',avatar TEXT NOT NULL DEFAULT '🌱',theme TEXT NOT NULL DEFAULT 'green',active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS announcements(id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,courseId TEXT REFERENCES courses(id) ON DELETE CASCADE,authorId TEXT NOT NULL REFERENCES users(id),published INTEGER NOT NULL DEFAULT 1,createdAt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,actorId TEXT NOT NULL REFERENCES users(id),action TEXT NOT NULL,targetId TEXT NOT NULL,createdAt TEXT NOT NULL);`);
