import { Request, Response } from "express";
import User from "../models/User";
import { hash, compare } from "bcrypt";
import { sign, verify } from "jsonwebtoken";
import {
  sendOnboardingEmail,
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendPasswordResetSuccessEmail,
} from "../services/emailService";
import {
  generateVerificationCode,
  generateResetToken,
} from "../utils/codeGenerator";

export const handleSignup = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    }).exec();

    if (existingUser) {
      res.status(409).json({ message: "User already exists" });
      return;
    }

    const hashedPassword = await hash(password, 10);
    const verificationCode = generateVerificationCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 Minutes
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      emailVerificationCode: verificationCode,
      emailVerificationExpiresAt: verificationExpires,
    });

    await sendVerificationEmail(email, username, verificationCode);

    res.status(201).json({
      message:
        "User registered successfully. Please check your email for verification code",
      user: { id: user._id, username: username, email: user.email },
    });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const handleVerifyEmail = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, verificationCode } = req.body;

    const user = await User.findOne({
      email,
      emailVerificationCode: verificationCode,
      verificationTokenExpiresAt: { $gt: Date.now() },
    }).exec();

    if (!user) {
      res.status(400).json({ message: "Invalid token or token has expired." });
      return;
    }

    user.emailVerified = true;
    user.emailVerificationCode = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();

    await sendOnboardingEmail(user.email, user.username);

    res.sendStatus(204);
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const handleResendVerificationCode = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body;

    const user = await User.findOne({
      email,
      emailVerified: false, // only find the user if they actually need verification
    }).exec();

    if (!user) {
      res.json({
        message: "If an account exists, a new code has been sent.",
      });
      return;
    }

    const verificationCode = generateVerificationCode();
    const verificationExpires = new Date(Date.now() + 10 * 60 * 1000);

    user.emailVerificationCode = verificationCode;
    user.emailVerificationExpiresAt = verificationExpires;
    await user.save();

    await sendVerificationEmail(email, user.username, verificationCode);
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const handleSignin = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email }).exec();
    if (!user) {
      res.status(401).json({ message: "Invalid Credentials" });
      return;
    }

    if (!user.emailVerified) {
      res.status(401).json({
        message: "Invalid Credentials",
      });
      return;
    }

    const isMatch = await compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const accessToken = sign(
      {
        username: user.username,
        role: user.role,
      },
      process.env.ACCESS_TOKEN_SECRET!,
      { expiresIn: "15m" },
    );

    const refreshToken = sign(
      { username: user.username },
      process.env.REFRESH_TOKEN_SECRET!,
      { expiresIn: "7d" },
    );

    user.refreshToken = refreshToken;
    await user.save();

    res.cookie("jwt", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken, role: user.role });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const handleForgotPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email }).exec();
    if (!user) {
      res.json({
        message:
          "If an account exists, a reset link will be sent to your email",
      });
      return;
    }

    const resetToken = generateResetToken();
    const resetTokenExpiredAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    user.passwordResetToken = resetToken;
    user.passwordResetExpiresAt = resetTokenExpiredAt;
    await user.save();

    await sendPasswordResetEmail(user.email, resetToken);

    res.json({
      message: "If an account exists, a reset link will be sent to your email",
    });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const handleResetPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { token, newPassword } = req.body;

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpiresAt: { $gt: Date.now() },
    }).exec();
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const hashedPassword = await hash(newPassword, 10);

    user.password = hashedPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpiresAt = undefined;
    user.refreshToken = undefined; // Invalidate all sessions
    await user.save();

    await sendPasswordResetSuccessEmail(user.email, user.username);

    res.json({ message: "Password reset successful. You can now log in." });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const handleRefreshToken = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const cookies = req.cookies;

    if (!cookies?.jwt) {
      res.sendStatus(401);
      return;
    }

    const refreshToken = cookies.jwt;

    const user = await User.findOne({ refreshToken }).exec();
    if (!user) {
      res.sendStatus(403);
      return;
    }

    verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET!,
      (err: Error | null, decoded: any) => {
        if (err || user.username !== decoded.username) {
          return res.status(403).json({ message: "Forbidden" });
        }

        const accessToken = sign(
          {
            username: decoded.username,
            role: user.role,
          },
          process.env.ACCESS_TOKEN_SECRET!,
          { expiresIn: "15m" },
        );

        res.json({ accessToken, role: user.role });
      },
    );
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};

export const handleSignOut = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const cookies = req.cookies;

    if (!cookies?.jwt) {
      res.sendStatus(204);
      return;
    }

    const refreshToken = cookies.jwt;

    const user = await User.findOne({ refreshToken }).exec();
    if (!user) {
      res.clearCookie("jwt", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "none",
      });
      res.sendStatus(204);
      return;
    }

    user.refreshToken = "";
    await user.save();

    res.clearCookie("jwt", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "none",
    });
    res.sendStatus(204);
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Server error",
    });
    console.error(error);
  }
};
