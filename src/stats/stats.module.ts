import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StatsService } from './stats.service';
import { StatsController } from './stats.controller';
import { User, UserSchema } from '../schemas/user.schema';
import { Meal, MealSchema } from '../schemas/meal.schema';
import { WaterEntry, WaterEntrySchema } from '../schemas/water-entry.schema';
import { StepRecord, StepRecordSchema } from '../schemas/step-record.schema';
import { WorkoutLog, WorkoutLogSchema } from '../schemas/workout-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Meal.name, schema: MealSchema },
      { name: WaterEntry.name, schema: WaterEntrySchema },
      { name: StepRecord.name, schema: StepRecordSchema },
      { name: WorkoutLog.name, schema: WorkoutLogSchema },
    ]),
  ],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
