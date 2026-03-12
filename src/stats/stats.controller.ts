import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { StatsService } from './stats.service';

@Controller('stats')
@UseGuards(AuthGuard('jwt'))
export class StatsController {
  constructor(private statsService: StatsService) {}

  @Get('dashboard')
  async getDashboardStats(@Request() req: any) {
    return this.statsService.getDashboardStats(req.user.userId);
  }

  @Get('weekly')
  async getWeeklyOverview(@Request() req: any) {
    return this.statsService.getWeeklyOverview(req.user.userId);
  }
}
