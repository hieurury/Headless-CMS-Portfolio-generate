import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Account, AccountDocument } from './schemas/account.schema';
@Injectable()
export class AccountsRepository {
  constructor(
    @InjectModel(Account.name) private accountModel: Model<AccountDocument>,
  ) {}
  create(data: Pick<Account, 'email' | 'password' | 'username'>) {
    const account = new this.accountModel({
      email: data.email,
      password: data.password,
      username: data.username,
    });

    return account.save();
  }
  findByEmail(email: string) {
    return this.accountModel.findOne({ email }).exec();
  }
  findByIdentifier(cleanId: string) {
    return this.accountModel
      .findOne({
        $or: [{ email: cleanId }, { username: cleanId }],
      })
      .exec();
  }

  async findById(id: string): Promise<AccountDocument | null> {
    return this.accountModel.findById(id).exec();
  }

  findByUsername(username: string) {
    return this.accountModel.findOne({ username }).exec();
  }
  async updateUsername(accountId: string, username: string) {
    await this.accountModel.findByIdAndUpdate(accountId, { username }).exec();
  }
  async savePasswordReset(account: AccountDocument, hashed: string) {
    account.password = hashed;
    account.resetPasswordCode = undefined;
    account.resetPasswordCodeExpires = undefined;
    await account.save();
  }
  // ─── OTP Management ──────────────────────────────────────────────────────────

  async setVerificationCode(
    accountId: string,
    codeHash: string,
    expires: Date,
  ): Promise<void> {
    await this.accountModel
      .findByIdAndUpdate(accountId, {
        verificationCode: codeHash,
        verificationCodeExpires: expires,
      })
      .exec();
  }

  async activateAccount(accountId: string): Promise<void> {
    await this.accountModel
      .findByIdAndUpdate(accountId, {
        isEmailVerified: true,
        isActive: true,
        verificationCode: undefined,
        verificationCodeExpires: undefined,
      })
      .exec();
  }

  async setResetPasswordCode(
    accountId: string,
    codeHash: string,
    expires: Date,
  ): Promise<void> {
    await this.accountModel
      .findByIdAndUpdate(accountId, {
        resetPasswordCode: codeHash,
        resetPasswordCodeExpires: expires,
      })
      .exec();
  }

  // ─── Token Management ────────────────────────────────────────────────────────

  async updateRefreshToken(
    accountId: string,
    hashedToken: string | null,
  ): Promise<void> {
    await this.accountModel
      .findByIdAndUpdate(accountId, { refreshToken: hashedToken })
      .exec();
  }
}
