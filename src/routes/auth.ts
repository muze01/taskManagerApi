import { Router } from "express";
import {
    handleSignup,
    handleVerifyEmail,
    handleResendVerificationCode,
    handleSignin,
    handleForgotPassword,
    handleResetPassword,
    handleRefreshToken,
    handleSignOut,
} from "../controllers/authController";
import { validate } from "../middleware/validate";
import {
    signupSchema,
    signinSchema,
    verifyEmailSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    resendCodeSchema,
} from "../validators/authValidator";
import {
    authRateLimiter,
    resendRateLimiter,
} from "../middleware/rateLimiter";

const router = Router();

// Registration & Verification
router.post(
    "/signup", 
    authRateLimiter, 
    validate(signupSchema), 
    handleSignup
);
router.post(
    "/verify-email",
    authRateLimiter,
    validate(verifyEmailSchema),
    handleVerifyEmail,
);
router.post(
    "/resend-code",
    resendRateLimiter,
    validate(resendCodeSchema),
    handleResendVerificationCode,
);

// Login & Token Management
router.post(
    "/signin", 
    authRateLimiter, 
    validate(signinSchema), 
    handleSignin
);
router.get("/refresh", handleRefreshToken);
router.get("/signout", handleSignOut);

// Password Reset
router.post(
    "/forgot-password",
    authRateLimiter,
    validate(forgotPasswordSchema),
    handleForgotPassword,
);
router.post(
    "/reset-password",
    authRateLimiter,
    validate(resetPasswordSchema),
    handleResetPassword,
);

export default router;
