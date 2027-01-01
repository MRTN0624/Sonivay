import pg from 'pg';
export function createPool(env = process.env) {
    if (!env.DATABASE_URL) throw new Error('Configura DATABASE_URL en .env');
    const pool = new pg.Pool({connectionString: env.DATABASE_URL, max: 5, connectionTimeoutMillis: 5000});
    pool.on('error', error => console.error('Error PostgreSQL:', error.message));
    return pool;
}
