import { Controller, Post, Get, Body, Param, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { WorkoutService } from './workout.service';

@Controller('workout')
@UseGuards(AuthGuard('jwt'))
export class WorkoutController {
  constructor(private workoutService: WorkoutService) {}

  @Get('today')
  async getTodayWorkout(@Request() req: any) {
    return this.workoutService.getTodayWorkout(req.user.userId);
  }

  @Get('week')
  async getWeekPlan(@Request() req: any) {
    return this.workoutService.getWeekPlan(req.user.userId);
  }

  @Post('complete')
  async completeWorkout(
    @Request() req: any,
    @Body() body: { workoutId: string; completedSets: Record<string, number> },
  ) {
    return this.workoutService.completeWorkout(
      req.user.userId,
      body.workoutId,
      body.completedSets,
    );
  }

  @Post('regenerate')
  async regenerateWorkouts(@Request() req: any) {
    return this.workoutService.regenerateWeeklyPlan(req.user.userId);
  }

  @Post('swap/:dayOfWeek')
  async swapDayWorkout(
    @Request() req: any,
    @Param('dayOfWeek') dayOfWeek: string,
  ) {
    return this.workoutService.swapDayWorkout(req.user.userId, dayOfWeek);
  }
}
