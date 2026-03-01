import { Request, Response, NextFunction } from "express";
import { verify } from 'jsonwebtoken';

interface JwtPayload {
    username: string;
    role: number;
}

export const verifyJWT = (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        res.sendStatus(401);
        return;
    }

    const token = authHeader.split(' ')[1];
    verify(
        token,
        process.env.ACCESS_TOKEN_SECRET!,
        (error: Error | null, decoded: any) => {
            if (error) {
                res.sendStatus(403);
                return;
            }

            const payload = decoded as JwtPayload;
            req.user = payload.username;
            req.role = payload.role;
            next();
        },
    );
};