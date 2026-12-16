import mysql from "mysql2/promise";

export function getConnectionOptions() {
  const { MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD } = process.env;
  const port = Number(process.env.MYSQL_PORT ?? 3306);

  if (!MYSQL_DATABASE || !MYSQL_USER || MYSQL_PASSWORD === undefined) {
    throw new Error("Configure MYSQL_DATABASE, MYSQL_USER e MYSQL_PASSWORD.");
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("MYSQL_PORT deve ser um número inteiro entre 1 e 65535.");
  }

  const host = process.env.MYSQL_HOST?.trim() || "127.0.0.1";
  const local = ["localhost", "127.0.0.1", "::1"].includes(host);
  const ca = process.env.MYSQL_SSL_CA?.replace(/\\n/g, "\n");
  return {
    host,
    connectTimeout: 5000,
    ...(!local || ca ? { ssl: { rejectUnauthorized: true, verifyIdentity: true, ...(ca ? { ca } : {}) } } : {}),
    port,
    database: MYSQL_DATABASE,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    charset: "utf8mb4",
    dateStrings: true,
  };
}

let pool;

export function getDatabasePool() {
  pool ??= mysql.createPool({
    ...getConnectionOptions(),
    connectionLimit: 8,
    queueLimit: 64,
    waitForConnections: true,
  });
  return pool;
}
