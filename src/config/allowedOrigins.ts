const originsString = process.env.ALLOWED_ORIGINS || "";
export const allowedOrigins = originsString.split(",");
