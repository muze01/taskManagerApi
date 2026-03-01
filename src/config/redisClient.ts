import Redis from "ioredis";

const redisClient = new Redis(
    process.env.NODE_ENV === "production"
        ? process.env.REDIS_URL!
        : process.env.REDIS_URL_LOCAL!,
);

redisClient.on("connect", () => {
    console.log("Redis connected");
});

redisClient.on("error", (err) => {
    console.error("Redis error:", err);
});

export default redisClient;
