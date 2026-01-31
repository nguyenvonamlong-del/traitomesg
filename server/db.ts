import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
}

// Convert to pooled connection URL for better scalability
// Adds "-pooler" to the Neon database host for connection pooling
function getPooledConnectionString(url: string): string {
  try {
    const parsed = new URL(url);
    // Check if it's a Neon database and not already using pooler
    if (parsed.hostname.includes('.neon.tech') && !parsed.hostname.includes('-pooler')) {
      // Add -pooler before the region (e.g., .us-east-2.aws.neon.tech)
      parsed.hostname = parsed.hostname.replace('.us-', '-pooler.us-');
      parsed.hostname = parsed.hostname.replace('.eu-', '-pooler.eu-');
      parsed.hostname = parsed.hostname.replace('.ap-', '-pooler.ap-');
      console.log('Using pooled database connection for better scalability');
    }
    return parsed.toString();
  } catch {
    // If URL parsing fails, return original
    return url;
  }
}

const connectionString = getPooledConnectionString(process.env.DATABASE_URL);

// Optimize connection pool for production scalability
const pool = new Pool({
  connectionString,
  max: 20, // Increased for pooled connections
  idleTimeoutMillis: 30000, // Close idle connections after 30s
  connectionTimeoutMillis: 10000, // Timeout for new connections
});

// Handle pool errors gracefully
pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err);
});

export const db = drizzle(pool, { schema });
