import { AccountsRepository } from './accounts.repository';
import { UserProfilesRepository } from './user-profiles.repository';
import { Injectable, ConflictException } from '@nestjs/common';
import { AccountDocument } from './schemas/account.schema';
import { UserProfileDocument } from './schemas/user-profile.schema';

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{2,29}$/;

@Injectable()
export class AccountsService {
  constructor(
    private readonly accounts: AccountsRepository,
    private readonly profiles: UserProfilesRepository,
  ) {}
  async create(data: {
    email: string;
    password: string;
    username: string;
  }): Promise<{ account: AccountDocument; profile: UserProfileDocument }> {
    const savedAccount = await this.accounts.create(data);
    const savedProfile = await this.profiles.create(savedAccount._id, data);
    return { account: savedAccount, profile: savedProfile };
  }

  // ─── Lookup ──────────────────────────────────────────────────────────────────

  async findByEmail(email: string): Promise<AccountDocument | null> {
    if (!email) return null;

    return this.accounts.findByEmail(email.trim().toLowerCase());
  }

  async findByIdentifier(identifier: string): Promise<AccountDocument | null> {
    if (!identifier) return null;
    const cleanId = identifier.trim().toLowerCase();

    return this.accounts.findByIdentifier(cleanId);
  }

  async findById(id: string): Promise<AccountDocument | null> {
    return this.accounts.findById(id);
  }

  async findByUsername(username: string): Promise<AccountDocument | null> {
    if (!username) return null;

    return this.accounts.findByUsername(username.trim().toLowerCase());
  }
  findPublicProfile(username: string) {
    return this.profiles.findPublicProfile(username.toLowerCase());
  }
  listForSitemap() {
    return this.profiles.listForSitemap();
  }
  getPublicProfile(username: string) {
    return this.profiles.getPublicProfile(username.trim().toLowerCase());
  }
  getProfileByAccountId(accountId: string) {
    return this.profiles.getProfileByAccountId(accountId);
  }
  // ─── Username availability ──────────────────────────────────────────────────

  /**
   * Check if a username is valid format and not taken.
   * Returns { available: true } or { available: false, reason: string }
   */
  async checkUsername(
    username: string,
    excludeAccountId?: string,
  ): Promise<{ available: boolean; reason?: string }> {
    if (!username) return { available: false, reason: 'Username is required' };

    if (!USERNAME_REGEX.test(username)) {
      return {
        available: false,
        reason:
          'Username must be 3–30 characters and contain only a-z, 0-9, - or _',
      };
    }

    const existing = await this.profiles.findConflict(
      username.toLowerCase(),
      excludeAccountId,
    );
    if (existing) {
      return { available: false, reason: 'Username is already taken' };
    }

    return { available: true };
  }

  setVerificationCode(accountId: string, codeHash: string, expires: Date) {
    return this.accounts.setVerificationCode(accountId, codeHash, expires);
  }
  activateAccount(accountId: string) {
    return this.accounts.activateAccount(accountId);
  }
  setResetPasswordCode(accountId: string, codeHash: string, expires: Date) {
    return this.accounts.setResetPasswordCode(accountId, codeHash, expires);
  }
  updateRefreshToken(accountId: string, hashedToken: string | null) {
    return this.accounts.updateRefreshToken(accountId, hashedToken);
  }
  savePasswordReset(account: AccountDocument, hashed: string) {
    return this.accounts.savePasswordReset(account, hashed);
  }
  // ─── Profile Update ──────────────────────────────────────────────────────────

  async updateProfile(
    accountId: string,
    data: {
      username?: string;
      fullName?: string | null;
      avatar?: string;
      background?: string;
      age?: number;
      slogan?: string;
      occupation?: string;
      interests?: string[];
    },
  ): Promise<UserProfileDocument | null> {
    // If username is being changed, update Account too
    if (data.username) {
      const check = await this.checkUsername(data.username, accountId);
      if (!check.available) {
        throw new ConflictException(
          check.reason ?? 'Username is already taken',
        );
      }

      await this.accounts.updateUsername(accountId, data.username);
    }

    const update = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== undefined),
    );

    return this.profiles.update(accountId, update);
  }
  getDistinctInterests() {
    return this.profiles.getDistinctInterests();
  }
}
