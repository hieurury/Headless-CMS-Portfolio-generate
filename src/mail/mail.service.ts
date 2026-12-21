import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { verifyEmailTemplate } from './templates/verify-email.template';
import { resetPasswordTemplate } from './templates/reset-password.template';
import { otpTemplate, OtpPurpose } from './templates/otp.template';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly fromAddress: string;
  private readonly fromName = 'Ruryfo CMS';

  constructor(configService: ConfigService) {
    const startTls = configService.getOrThrow<boolean>('email.startTls');
    this.fromAddress = configService.getOrThrow<string>('email.from');
    this.transporter = nodemailer.createTransport({
      host: configService.getOrThrow<string>('email.host'),
      port: configService.getOrThrow<number>('email.port'),
      secure: !startTls,
      requireTLS: startTls,
      auth: {
        user: configService.getOrThrow<string>('email.user'),
        pass: configService.getOrThrow<string>('email.password'),
      },
    });
  }

  async onModuleInit() {
    await this.transporter.verify();
  }

  // ─── Generic send ────────────────────────────────────────────────────────────

  /**
   * Low-level method to send any email with HTML and plain text.
   */
  async sendMail(
    to: string,
    subject: string,
    html: string,
    text?: string,
  ): Promise<void> {
    try {
      const info = await this.transporter.sendMail({
        from: this.fromAddress,
        to: to.trim().toLowerCase(),
        subject,
        text,
        html,
      });
      this.logger.log(`SMTP accepted message ${info.messageId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send email to ${to}: ${error?.message ?? error}`,
      );
      throw error;
    }
  }

  // ─── Auth Emails ─────────────────────────────────────────────────────────────

  /**
   * Send email verification link to a newly registered user.
   */
  async sendVerifyEmail(
    to: string,
    name: string,
    verifyUrl: string,
  ): Promise<void> {
    const html = verifyEmailTemplate(name, verifyUrl, this.fromName);
    const text = `Xin chào ${name},\n\nCảm ơn bạn đã đăng ký tài khoản tại ${this.fromName}.\nVui lòng truy cập đường link sau để xác thực email của bạn:\n${verifyUrl}\n\nLink có hiệu lực trong 24 giờ.`;
    await this.sendMail(
      to,
      `[${this.fromName}] Xác thực địa chỉ Email`,
      html,
      text,
    );
  }

  /**
   * Send a password reset link to the user.
   */
  async sendResetPasswordEmail(
    to: string,
    name: string,
    resetUrl: string,
  ): Promise<void> {
    const html = resetPasswordTemplate(name, resetUrl, this.fromName);
    const text = `Xin chào ${name},\n\nChúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản tại ${this.fromName}.\nVui lòng truy cập đường link sau để đặt lại mật khẩu:\n${resetUrl}\n\nLink có hiệu lực trong 1 giờ. Nếu bạn không yêu cầu, vui lòng bỏ qua email này.`;
    await this.sendMail(
      to,
      `[${this.fromName}] Yêu cầu đặt lại mật khẩu`,
      html,
      text,
    );
  }

  /**
   * Send a 6-digit OTP code email.
   * Used for both email verification and password reset.
   */
  async sendOtpEmail(
    to: string,
    name: string,
    code: string,
    purpose: OtpPurpose,
  ): Promise<void> {
    const html = otpTemplate(name, code, purpose, this.fromName);
    const subject =
      purpose === 'verify-email'
        ? `[${this.fromName}] Mã xác thực Email — ${code}`
        : `[${this.fromName}] Mã đặt lại mật khẩu — ${code}`;
    const text =
      purpose === 'verify-email'
        ? `Xin chào ${name},\n\nMã xác thực email của bạn tại ${this.fromName} là: ${code}\nMã có hiệu lực trong 10 phút. Tuyệt đối không chia sẻ mã này với bất kỳ ai.`
        : `Xin chào ${name},\n\nMã đặt lại mật khẩu của bạn tại ${this.fromName} là: ${code}\nMã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu, vui lòng bỏ qua email này.`;

    await this.sendMail(to, subject, html, text);
  }
}
