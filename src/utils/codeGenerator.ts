import crypto from 'crypto';

// returns 6-digit verification code
export const generateVerificationCode = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

export const generateResetToken = (): string => {
    return crypto.randomBytes(32).toString('hex');
};