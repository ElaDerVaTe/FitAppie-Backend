import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { ProfileModule } from './profile/profile.module';
import { CaloriesModule } from './calories/calories.module';
import { StepsModule } from './steps/steps.module';
import { WorkoutModule } from './workout/workout.module';
import { StatsModule } from './stats/stats.module';
import { AiCoachModule } from './ai-coach/ai-coach.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/fitappie'),
    AuthModule,
    ProfileModule,
    CaloriesModule,
    StepsModule,
    WorkoutModule,
    StatsModule,
    AiCoachModule,
  ],
})
export class AppModule {}
