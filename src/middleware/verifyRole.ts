import { Request, Response, NextFunction } from 'express';
import { ROLES_LIST } from '../utils/rolesList';

export const verifyRole = () => {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (!req?.role) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        const hasRole = req.role === ROLES_LIST.Admin;
        if (!hasRole) {
            res.status(403).json({ message: 'Forbidden - Admin access required' });
            return;
        }

        next();
    };
};