export function postgresConfig(connectionString) {
  const needsSsl =
    /sslmode=(require|verify-ca|verify-full)/i.test(connectionString) ||
    /\.neon\.tech(?::|\/|$)/i.test(connectionString) ||
    process.env.DATABASE_SSL === "true";
  return {
    connectionString,
    ...(needsSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}
