import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  UserProfile,
  UserProfileDocument,
} from './schemas/user-profile.schema';
@Injectable()
export class UserProfilesRepository {
  constructor(
    @InjectModel(UserProfile.name)
    private profileModel: Model<UserProfileDocument>,
  ) {}
  create(
    accountId: Types.ObjectId,
    data: Pick<UserProfile, 'email' | 'username'>,
  ) {
    const profile = new this.profileModel({
      accountId: accountId,
      username: data.username,
      email: data.email,
    });

    return profile.save();
  }
  findPublicProfile(username: string) {
    return this.profileModel.findOne({ username: username }).lean().exec();
  }
  listForSitemap() {
    return this.profileModel
      .find()
      .select('accountId username updatedAt')
      .lean<
        Array<
          Pick<UserProfile, 'accountId' | 'username'> & { updatedAt?: Date }
        >
      >()
      .exec();
  }
  /** Get public profile by username — safe to return in API responses */
  async getPublicProfile(
    username: string,
  ): Promise<UserProfileDocument | null> {
    return this.profileModel.findOne({ username: username }).exec();
  }

  /** Get profile by accountId */
  async getProfileByAccountId(
    accountId: string,
  ): Promise<UserProfileDocument | null> {
    return this.profileModel
      .findOne({ accountId: new Types.ObjectId(accountId) })
      .exec();
  }

  findConflict(username: string, excludeAccountId?: string) {
    const query: Record<string, unknown> = {
      username: username,
    };
    if (excludeAccountId) {
      query['accountId'] = { $ne: new Types.ObjectId(excludeAccountId) };
    }

    return this.profileModel.findOne(query).exec();
  }
  update(accountId: string, update: Record<string, unknown>) {
    return this.profileModel
      .findOneAndUpdate({ accountId: new Types.ObjectId(accountId) }, update, {
        returnDocument: 'after',
      })
      .exec();
  }

  // ─── Distinct interests ───────────────────────────────────────────────────────

  async getDistinctInterests(): Promise<string[]> {
    return this.profileModel.distinct('interests').exec();
  }
}
