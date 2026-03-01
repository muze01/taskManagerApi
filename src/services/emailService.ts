import { Resend } from "resend";

const resend = new Resend(
  process.env.NODE_ENV === "production"
    ? process.env.RESEND_API_KEY
    : process.env.RESEND_API_KEY_LOCAL,
);
// TODO: NOT DONE UPDATING process.env.NODE_ENV === "production" HERE

export const sendTaskReminderEmail = async (
  to: string,
  taskTitle: string,
  dueDate: Date,
): Promise<void> => {
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
      to: [to],
      subject: `Task Reminder: ${taskTitle}`,
      html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #333;">Task Reminder</h2>
                        <p>Your task "<strong>${taskTitle}</strong>" is due on 
                            <strong>${dueDate.toLocaleDateString()}</strong>.
                        </p>
                        <p>Please complete it on time.</p>
                        <hr style="border: 1px solid #eee; margin: 20px 0;">
                        <p style="color: #666; font-size: 12px;">
                            This is an automated reminder from Task Manager API.
                        </p>
                    </div>
                `,
    });

    if (error) {
      console.error("Resend error:", error);
      throw error;
    }

    console.log(`Reminder email sent to ${to}. Email ID: ${data?.id}`);
  } catch (error) {
    console.error("Email sending failed:", error);
    throw error;
  }
};

export const sendOnboardingEmail = async (
  to: string,
  username: string,
): Promise<void> => {
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
      to: [to],
      subject: "Welcome to Task Manager!",
      html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #333;">Welcome ${username}! 🎉</h2>
                        <p>Your account has been successfully created.</p>
                        <p>You can now start managing your tasks efficiently.</p>
                        <hr style="border: 1px solid #eee; margin: 20px 0;">
                        <p style="color: #666; font-size: 12px;">
                            Task Manager API
                        </p>
                    </div>
                `,
    });

    if (error) {
      console.error("Resend error:", error);
    }

    console.log(`Welcome email sent to ${to}. Email ID: ${data?.id}`);
  } catch (error) {
    console.error("Welcome email failed:", error);
  }
};

export const sendPasswordResetEmail = async (
    to: string,
    resetToken: string,
): Promise<void> => {
    try {
        const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

        const { data, error } = await resend.emails.send({
        from: process.env.EMAIL_FROM || "onboarding@resend.dev",
        to: [to],
        subject: "Password Reset Request",
        html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #333;">Password Reset Request</h2>
                        <p>You requested to reset your password.</p>
                        <p>Your reset token:</p>
                        <div style="background-color: #f5f5f5; padding: 20px; margin: 20px 0;">
                            <code style="font-size: 16px; color: #007bff; word-break: break-all;">
                                ${resetToken}
                            </code>
                        </div>
                        <p>Or click the button below:</p>
                        <a href="${resetUrl}" 
                        style="display: inline-block; background-color: #007bff; color: white; 
                                padding: 12px 24px; text-decoration: none; border-radius: 5px; 
                                margin: 20px 0;">
                            Reset Password
                        </a>
                        <p style="color: #666; font-size: 14px;">
                            Or copy this link: <br>
                            <code style="font-size: 12px; word-break: break-all;">${resetUrl}</code>
                        </p>
                        <p style="color: #999; font-size: 12px;">
                            This link expires in <strong>1 hour</strong>. 
                            If you didn't request this, please ignore this email.
                        </p>
                    </div>
                `,
        });

        if (error) {
        console.error("Resend error:", error);
        throw error;
        }

        console.log(`Reset email sent to ${to}. Email ID: ${data?.id}`);
    } catch (error) {
        console.error("Reset email failed:", error);
        throw error;
    }
};

export const sendPasswordResetSuccessEmail = async (
    to: string,
    username: string,
): Promise<void> => {
    try {
        const { data, error } = await resend.emails.send({
        from: process.env.EMAIL_FROM || "onboarding@resend.dev",
        to: [to],
        subject: "Password Reset Successful",
        html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <h2 style="color: #333;">Password Reset Successful ✅</h2>
                            <p>Hi ${username},</p>
                            <p>Your password has been successfully reset.</p>
                            <p>You can now log in with your new password.</p>
                            <p style="color: #999; font-size: 12px; margin-top: 30px;">
                                If you didn't make this change, please contact support immediately.
                            </p>
                            <hr style="border: 1px solid #eee; margin: 20px 0;">
                            <p style="color: #999; font-size: 12px;">Task Manager API</p>
                        </div>
                    `,
        });

        if (error) {
        console.error("Resend error:", error);
        }

        console.log(`Confirmation email sent to ${to}. Email ID: ${data?.id}`);
    } catch (error) {
        console.error("Confirmation email failed:", error);
    }
};

export const sendVerificationEmail = async (
    to: string,
    username: string,
    verificationCode: string,
): Promise<void> => {
    try {
        const { data, error } = await resend.emails.send({
        from: process.env.EMAIL_FROM || "onboarding@resend.dev",
        to: [to],
        subject: "Verify Your Email",
        html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">Welcome ${username}! 🎉</h2>
                    <p>Thank you for registering. Please verify your email address.</p>
                    <div style="background-color: #f5f5f5; padding: 20px; margin: 20px 0; text-align: center;">
                        <p style="margin: 0; color: #666; font-size: 14px;">Your verification code:</p>
                        <h1 style="margin: 10px 0; color: #007bff; font-size: 36px; letter-spacing: 8px;">
                            ${verificationCode}
                        </h1>
                    </div>
                    <p style="color: #666;">This code expires in <strong>10 minutes</strong>.</p>
                    <p style="color: #666; font-size: 12px;">
                        If you didn't request this, please ignore this email.
                    </p>
                    <hr style="border: 1px solid #eee; margin: 20px 0;">
                    <p style="color: #999; font-size: 12px;">Task Manager API</p>
                </div>
            `,
        });

        if (error) {
        console.error("Resend error:", error);
        throw error;
        }

        console.log(`Verification email sent to ${to}. Email ID: ${data?.id}`);
    } catch (error) {
        console.error("Verification email failed:", error);
        throw error;
    }
};
