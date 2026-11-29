import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';

const migrationsUrl = new URL('../../migrations/', import.meta.url);
const migrationDir = fileURLToPath(migrationsUrl);
const files = (await readdir(migrationDir)).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
for (const file of files) await pool.query(await readFile(new URL(file, migrationsUrl), 'utf8'));
await pool.end();
console.log('Database migration completed.');
