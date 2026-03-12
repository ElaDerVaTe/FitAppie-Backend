import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { StepsService } from './steps.service';

@Controller('steps')
@UseGuards(AuthGuard('jwt'))
export class StepsController {
  constructor(private stepsService: StepsService) {}

  @Post('sync')
  async syncSteps(
    @Request() req: any,
    @Body() body: { steps: number; distance: number; caloriesBurned: number; source?: string },
  ) {
    return this.stepsService.syncSteps(
      req.user.userId,
      body.steps,
      body.distance,
      body.caloriesBurned,
      body.source,
    );
  }

  @Get('today')
  async getTodaySteps(@Request() req: any) {
    const today = await this.stepsService.getTodaySteps(req.user.userId);
    const weekHistory = await this.stepsService.getWeekHistory(req.user.userId);
    return {
      today: today.steps || 0,
      target: 8000,
      distance: today.distance || 0,
      caloriesBurned: today.caloriesBurned || 0,
      weekHistory,
    };
  }

  @Get('week')
  async getWeekHistory(@Request() req: any) {
    return this.stepsService.getWeekHistory(req.user.userId);
  }
}
