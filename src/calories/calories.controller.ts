import { Controller, Post, Get, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CaloriesService } from './calories.service';

@Controller('calories')
@UseGuards(AuthGuard('jwt'))
export class CaloriesController {
  constructor(private caloriesService: CaloriesService) {}

  @Post('meals')
  async addMeal(@Request() req: any, @Body() body: any) {
    return this.caloriesService.addMeal(req.user.userId, body);
  }

  @Post('meals/analyze-photo')
  async analyzePhoto(@Request() req: any, @Body() body: { imageBase64: string }) {
    return this.caloriesService.analyzePhotoWithAI(body.imageBase64);
  }

  @Get('meals/today')
  async getTodayMeals(@Request() req: any) {
    return this.caloriesService.getTodayMeals(req.user.userId);
  }

  @Delete('meals/:id')
  async deleteMeal(@Request() req: any, @Param('id') id: string) {
    return this.caloriesService.deleteMeal(req.user.userId, id);
  }

  @Post('water')
  async addWater(@Request() req: any, @Body() body: { amount: number }) {
    return this.caloriesService.addWater(req.user.userId, body.amount);
  }

  @Get('water/today')
  async getTodayWater(@Request() req: any) {
    return this.caloriesService.getTodayWater(req.user.userId);
  }

  @Get('summary/today')
  async getTodaySummary(@Request() req: any) {
    return this.caloriesService.getTodayCalorieSummary(req.user.userId);
  }
}
