import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';
import { Meal, MealDocument } from '../schemas/meal.schema';
import { WaterEntry, WaterEntryDocument } from '../schemas/water-entry.schema';
import { StepRecord, StepRecordDocument } from '../schemas/step-record.schema';
import { WorkoutLog, WorkoutLogDocument } from '../schemas/workout-log.schema';

@Injectable()
export class StatsService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Meal.name) private mealModel: Model<MealDocument>,
    @InjectModel(WaterEntry.name)
    private waterEntryModel: Model<WaterEntryDocument>,
    @InjectModel(StepRecord.name)
    private stepRecordModel: Model<StepRecordDocument>,
    @InjectModel(WorkoutLog.name)
    private workoutLogModel: Model<WorkoutLogDocument>,
  ) {}

  async getDashboardStats(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const user = await this.userModel.findById(userId).select('plan streak name');

    // Run all queries in parallel
    const [meals, waterEntries, stepRecord, todayWorkoutLog] =
      await Promise.all([
        this.mealModel.find({
          userId,
          date: { $gte: today, $lt: tomorrow },
        }),
        this.waterEntryModel.find({
          userId,
          date: { $gte: today, $lt: tomorrow },
        }),
        this.stepRecordModel.findOne({
          userId,
          date: { $gte: today, $lt: tomorrow },
        }),
        this.workoutLogModel.findOne({
          userId,
          date: { $gte: today, $lt: tomorrow },
        }),
      ]);

    // Calculate calorie totals
    const calorieTotal = meals.reduce((sum, m) => sum + m.calories, 0);
    const proteinTotal = meals.reduce((sum, m) => sum + (m.protein || 0), 0);
    const carbsTotal = meals.reduce((sum, m) => sum + (m.carbs || 0), 0);
    const fatTotal = meals.reduce((sum, m) => sum + (m.fat || 0), 0);

    // Calculate water total (ml → liters)
    const waterTotalMl = waterEntries.reduce((sum, w) => sum + w.amount, 0);
    const waterTotalLiters = waterTotalMl / 1000;

    // Steps
    const stepsToday = stepRecord?.steps || 0;
    const distanceToday = stepRecord?.distance || 0;
    const caloriesBurnedFromSteps = stepRecord?.caloriesBurned || 0;

    // Workout
    const workoutCompleted = !!todayWorkoutLog;

    const plan = user?.plan;

    return {
      name: user?.name || '',
      streak: user?.streak || 0,
      calories: {
        consumed: calorieTotal,
        target: plan?.dailyCalories || 2000,
        protein: proteinTotal,
        carbs: carbsTotal,
        fat: fatTotal,
        macroTargets: plan?.macros || null,
      },
      water: {
        consumed: waterTotalLiters,
        target: plan?.dailyWaterLiters || 2.5,
        consumedMl: waterTotalMl,
      },
      steps: {
        current: stepsToday,
        target: plan?.dailySteps || 8000,
        distance: distanceToday,
        caloriesBurned: caloriesBurnedFromSteps,
      },
      workout: {
        completed: workoutCompleted,
        targetPerWeek: plan?.workoutsPerWeek || 4,
      },
    };
  }

  async getWeeklyOverview(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const [meals, waterEntries, stepRecords, workoutLogs] = await Promise.all([
      this.mealModel.find({
        userId,
        date: { $gte: weekAgo },
      }),
      this.waterEntryModel.find({
        userId,
        date: { $gte: weekAgo },
      }),
      this.stepRecordModel.find({
        userId,
        date: { $gte: weekAgo },
      }),
      this.workoutLogModel.find({
        userId,
        date: { $gte: weekAgo },
      }),
    ]);

    // Build daily breakdown
    const days: any[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const dayMeals = meals.filter(
        (m) => m.date >= date && m.date < nextDate,
      );
      const dayWater = waterEntries.filter(
        (w) => w.date >= date && w.date < nextDate,
      );
      const daySteps = stepRecords.find(
        (s) => s.date >= date && s.date < nextDate,
      );
      const dayWorkout = workoutLogs.find(
        (w) => w.date >= date && w.date < nextDate,
      );

      days.push({
        date: date.toISOString().split('T')[0],
        dayName: date.toLocaleDateString('en', { weekday: 'short' }),
        calories: dayMeals.reduce((sum, m) => sum + m.calories, 0),
        waterMl: dayWater.reduce((sum, w) => sum + w.amount, 0),
        steps: daySteps?.steps || 0,
        workoutCompleted: !!dayWorkout,
      });
    }

    return {
      days,
      workoutsThisWeek: workoutLogs.length,
    };
  }
}
