import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { CaloriesController } from './calories.controller';
import { CaloriesService } from './calories.service';
import { Meal, MealSchema } from '../schemas/meal.schema';
import { WaterEntry, WaterEntrySchema } from '../schemas/water-entry.schema';

@Module({
  imports: [
    ConfigModule,
    MongooseModule.forFeature([
      { name: Meal.name, schema: MealSchema },
      { name: WaterEntry.name, schema: WaterEntrySchema },
    ]),
  ],
  controllers: [CaloriesController],
  providers: [CaloriesService],
  exports: [CaloriesService],
})
export class CaloriesModule {}
