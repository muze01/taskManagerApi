import { Request, Response, NextFunction } from 'express';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import redisClient from '../config/redisClient';
import { ROLES_LIST } from '../utils/rolesList'; 
const WHITELISTED_IPS = ['127.0.0.1', '::1']; // Localhost and internal IPs

// 1. Define the "Lanes" (Limiters)
// Standard User: 100 requests per 15 minutes
const generalLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'limiter_general',
    points: 100, 
    duration: 15 * 60, // 15 minutes in seconds
});

// Admin VIP: 1000 requests per 15 minutes
const adminLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'limiter_admin',
    points: 1000, 
    duration: 15 * 60, 
});

// Strict Auth Limiter: 5 attempts per 1 hour
const authLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'limiter_auth_strict',
    points: 5, 
    duration: 60 * 60, // 1 hour in seconds
    blockDuration: 60 * 15, // Optional: Hard-block for 15 mins if they hit the limit
});

// Strict Resend Limiter: 3 attempts per hour
// This prevents someone from flooding an inbox or your email quota
export const resendCodeLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: 'limiter_resend_email',
    points: 3, 
    duration: 60 * 60, // 1 hour window
    blockDuration: 60 * 15, // If they hit the limit, lock them out for 15 mins
});

// 2. The Middleware Logic
export const dynamicRateLimiter = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // A. Determine the Role & Identifier
        let limiter = generalLimiter; // Default to standard lane
        let key = req.ip || 'unknown'; // Default to IP for guests

        // If user is logged in (verifyJWT must run BEFORE this)
        if (req.user) {
            key = req.user;

            // Switch to VIP lane if Admin
            if (req.role === ROLES_LIST.Admin) {
                limiter = adminLimiter;
            }
        }

        // B. Attempt to Consume 1 Point
        const rateLimiterRes = await limiter.consume(key);
        
        // C. Add Headers (Good Practice)
        const headers = {
            "Retry-After": String(Math.round(rateLimiterRes.msBeforeNext / 1000)),
            "X-RateLimit-Limit": String(limiter.points),
            "X-RateLimit-Remaining": String(rateLimiterRes.remainingPoints),
            "X-RateLimit-Reset": new Date(Date.now() + rateLimiterRes.msBeforeNext).toISOString()
        };
        res.set(headers);
        
        next();

    } catch (rateLimiterRes: any) {
        // D. Handle Blocked Request
        res.status(429).json({
            message: "Too Many Requests",
            retryAfter: `${Math.round(rateLimiterRes.msBeforeNext / 1000)}s`
        });
    }
};

// Middleware specifically for Auth
export const authRateLimiter = async (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown'; 
    if (WHITELISTED_IPS.includes(key)) { // TODO: TEST THEN REMOVE BEFORE PROD
        return next();
    }

    try {
        await authLimiter.consume(key);
        next();
    } catch (rateLimiterRes: any) {
        res.status(429).json({
            message: "Too many login attempts. Please try again in 15 minutes.",
            retryAfter: `${Math.round(rateLimiterRes.msBeforeNext / 1000)}s`
        });
    }
};

export const resendRateLimiter = async (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown'; // Use IP because the user might not be logged in yet

    try {
        await resendCodeLimiter.consume(key);
        next();
    } catch (rateLimiterRes: any) {
        res.status(429).json({
            message: "Too many resend requests. Please wait before trying again.",
            retryAfter: `${Math.round(rateLimiterRes.msBeforeNext / 1000)}s`
        });
    }
};
