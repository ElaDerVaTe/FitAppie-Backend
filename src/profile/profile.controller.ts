import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ProfileService } from './profile.service';
import { CompleteProfileDto } from './profile.dto';

@Controller('profile')
export class ProfileController {
  constructor(private profileService: ProfileService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post('complete')
  async completeProfile(@Request() req: any, @Body() dto: CompleteProfileDto) {
    return this.profileService.completeProfile(req.user.userId, dto);
  }
}
