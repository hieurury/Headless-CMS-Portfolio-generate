import { UnauthorizedException } from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../../common/types/jwt-payload.type';

export { JwtPayload };

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('jwt.accessSecret'),
    });
  }

  validate(payload: JwtPayload): JwtPayload {
    if (typeof payload.sub !== 'string' || !isObjectIdOrHexString(payload.sub))
      throw new UnauthorizedException();
    // Returned value is attached to request.user
    return {
      sub: payload.sub,
      email: payload.email,
      username: payload.username,
    };
  }
}
