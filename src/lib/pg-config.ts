export function postgresConfig(connectionString: string): {
  connectionString: string;
  ssl?: { rejectUnauthorized: boolean };
  max?: number;
} {
  const needsSsl =
    /sslmode=(require|verify-ca|verify-full)/i.test(connectionString) ||
    /\.neon\.tech(?::|\/|$)/i.test(connectionString) ||
    process.env.DATABASE_SSL === "true";
  return {
    connectionString,
    ...(needsSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}
