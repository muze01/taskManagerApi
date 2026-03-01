import redisClient from "../config/redisClient";

export const clearCacheByPattern = async (pattern: string): Promise<void> => {
    let cursor = '0';
    let deleted = 0;
    
    do {
        const [newCursor, keys] = await redisClient.scan(
            cursor,
            'MATCH',
            pattern,
            'COUNT',
            100
        );
        
        cursor = newCursor;
        
        if (keys.length > 0) {
            await redisClient.del(...keys);
            deleted += keys.length;
        }
    } while (cursor !== '0');
    
    console.log(`Cleared ${deleted} cache keys matching: ${pattern}`);
};

export const clearTaskCache = () => clearCacheByPattern("tasks:*");
export const clearUserCache = () => clearCacheByPattern("users:*");
export const clearSpecificUserCache = (userId: string) =>
    clearCacheByPattern(`user:${userId}`);
export const clearSpecificTaskCache = (taskId: string) =>
    clearCacheByPattern(`task:${taskId}`);
