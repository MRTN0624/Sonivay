import { readFile } from 'node:fs/promises';
import { createPool } from './pool.js';
const pool = createPool();
try {
    await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
    console.log('Esquema inicializado');
} finally { await pool.end(); }
