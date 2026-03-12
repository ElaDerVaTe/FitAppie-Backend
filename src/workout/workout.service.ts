import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WorkoutPlan, WorkoutPlanDocument } from '../schemas/workout-plan.schema';
import { WorkoutLog, WorkoutLogDocument } from '../schemas/workout-log.schema';
import { User, UserDocument } from '../schemas/user.schema';

interface WorkoutPrefs {
  goal: string;
  workoutFrequency: string;
  activityLevel: string;
}

// Pre-built workout templates organized by goal
const WORKOUT_TEMPLATES = {
  lose_weight: {
    'Push Day': {
      muscleGroups: ['chest', 'shoulders', 'triceps'],
      exercises: [
        { name: 'Dumbbell Bench Press', sets: 4, reps: '10-12', restSeconds: 60, muscleGroup: 'chest' },
        { name: 'Incline DB Press', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'chest' },
        { name: 'Overhead Press', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'shoulders' },
        { name: 'Lateral Raises', sets: 3, reps: '15', restSeconds: 30, muscleGroup: 'shoulders' },
        { name: 'Tricep Dips', sets: 3, reps: '12-15', restSeconds: 45, muscleGroup: 'triceps' },
        { name: 'Overhead Tricep Extension', sets: 3, reps: '12-15', restSeconds: 45, muscleGroup: 'triceps' },
      ],
    },
    'Pull Day': {
      muscleGroups: ['back', 'biceps'],
      exercises: [
        { name: 'Lat Pulldown', sets: 4, reps: '10-12', restSeconds: 60, muscleGroup: 'back' },
        { name: 'Seated Cable Row', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'back' },
        { name: 'Face Pulls', sets: 3, reps: '15', restSeconds: 30, muscleGroup: 'back' },
        { name: 'Dumbbell Rows', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'back' },
        { name: 'Barbell Curls', sets: 3, reps: '10-12', restSeconds: 45, muscleGroup: 'biceps' },
        { name: 'Hammer Curls', sets: 3, reps: '12', restSeconds: 45, muscleGroup: 'biceps' },
      ],
    },
    'Leg Day': {
      muscleGroups: ['legs', 'glutes'],
      exercises: [
        { name: 'Barbell Squats', sets: 4, reps: '10-12', restSeconds: 90, muscleGroup: 'legs' },
        { name: 'Romanian Deadlift', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'legs' },
        { name: 'Leg Press', sets: 3, reps: '12-15', restSeconds: 60, muscleGroup: 'legs' },
        { name: 'Walking Lunges', sets: 3, reps: '12 each', restSeconds: 45, muscleGroup: 'legs' },
        { name: 'Leg Curls', sets: 3, reps: '12-15', restSeconds: 45, muscleGroup: 'legs' },
        { name: 'Calf Raises', sets: 4, reps: '15-20', restSeconds: 30, muscleGroup: 'legs' },
      ],
    },
    'HIIT Cardio': {
      muscleGroups: ['cardio', 'core'],
      exercises: [
        { name: 'Burpees', sets: 4, reps: '10', restSeconds: 30, muscleGroup: 'cardio' },
        { name: 'Mountain Climbers', sets: 4, reps: '20 each', restSeconds: 30, muscleGroup: 'cardio' },
        { name: 'Jump Squats', sets: 4, reps: '15', restSeconds: 30, muscleGroup: 'cardio' },
        { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 30, muscleGroup: 'core' },
        { name: 'Russian Twists', sets: 3, reps: '20 each', restSeconds: 30, muscleGroup: 'core' },
        { name: 'Bicycle Crunches', sets: 3, reps: '20 each', restSeconds: 30, muscleGroup: 'core' },
      ],
    },
  },
  gain_muscle: {
    'Chest & Triceps': {
      muscleGroups: ['chest', 'triceps'],
      exercises: [
        { name: 'Barbell Bench Press', sets: 5, reps: '5-8', restSeconds: 120, muscleGroup: 'chest' },
        { name: 'Incline Dumbbell Press', sets: 4, reps: '8-10', restSeconds: 90, muscleGroup: 'chest' },
        { name: 'Cable Flyes', sets: 3, reps: '12-15', restSeconds: 60, muscleGroup: 'chest' },
        { name: 'Close-Grip Bench Press', sets: 4, reps: '8-10', restSeconds: 90, muscleGroup: 'triceps' },
        { name: 'Skull Crushers', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'triceps' },
        { name: 'Tricep Pushdowns', sets: 3, reps: '12-15', restSeconds: 45, muscleGroup: 'triceps' },
      ],
    },
    'Back & Biceps': {
      muscleGroups: ['back', 'biceps'],
      exercises: [
        { name: 'Deadlift', sets: 5, reps: '5', restSeconds: 180, muscleGroup: 'back' },
        { name: 'Barbell Rows', sets: 4, reps: '6-8', restSeconds: 90, muscleGroup: 'back' },
        { name: 'Pull-ups', sets: 4, reps: '8-10', restSeconds: 90, muscleGroup: 'back' },
        { name: 'Lat Pulldown', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'back' },
        { name: 'EZ Bar Curls', sets: 4, reps: '8-10', restSeconds: 60, muscleGroup: 'biceps' },
        { name: 'Incline Dumbbell Curls', sets: 3, reps: '10-12', restSeconds: 45, muscleGroup: 'biceps' },
      ],
    },
    'Legs & Shoulders': {
      muscleGroups: ['legs', 'shoulders'],
      exercises: [
        { name: 'Barbell Squats', sets: 5, reps: '5-8', restSeconds: 180, muscleGroup: 'legs' },
        { name: 'Leg Press', sets: 4, reps: '8-10', restSeconds: 90, muscleGroup: 'legs' },
        { name: 'Romanian Deadlift', sets: 4, reps: '8-10', restSeconds: 90, muscleGroup: 'legs' },
        { name: 'Military Press', sets: 4, reps: '6-8', restSeconds: 90, muscleGroup: 'shoulders' },
        { name: 'Lateral Raises', sets: 4, reps: '12-15', restSeconds: 45, muscleGroup: 'shoulders' },
        { name: 'Rear Delt Flyes', sets: 3, reps: '12-15', restSeconds: 45, muscleGroup: 'shoulders' },
      ],
    },
    'Upper Body': {
      muscleGroups: ['chest', 'back', 'arms'],
      exercises: [
        { name: 'Bench Press', sets: 4, reps: '6-8', restSeconds: 120, muscleGroup: 'chest' },
        { name: 'Barbell Rows', sets: 4, reps: '6-8', restSeconds: 90, muscleGroup: 'back' },
        { name: 'Overhead Press', sets: 3, reps: '8-10', restSeconds: 90, muscleGroup: 'shoulders' },
        { name: 'Chin-ups', sets: 3, reps: '8-10', restSeconds: 90, muscleGroup: 'back' },
        { name: 'Dumbbell Curls', sets: 3, reps: '10-12', restSeconds: 45, muscleGroup: 'arms' },
        { name: 'Tricep Extensions', sets: 3, reps: '10-12', restSeconds: 45, muscleGroup: 'arms' },
      ],
    },
  },
  maintain_weight: {
    'Full Body A': {
      muscleGroups: ['chest', 'back', 'legs'],
      exercises: [
        { name: 'Bench Press', sets: 3, reps: '8-10', restSeconds: 90, muscleGroup: 'chest' },
        { name: 'Barbell Rows', sets: 3, reps: '8-10', restSeconds: 90, muscleGroup: 'back' },
        { name: 'Squats', sets: 3, reps: '8-10', restSeconds: 90, muscleGroup: 'legs' },
        { name: 'Overhead Press', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'shoulders' },
        { name: 'Bicep Curls', sets: 2, reps: '12', restSeconds: 45, muscleGroup: 'arms' },
        { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 30, muscleGroup: 'core' },
      ],
    },
    'Full Body B': {
      muscleGroups: ['legs', 'shoulders', 'core'],
      exercises: [
        { name: 'Deadlift', sets: 3, reps: '8', restSeconds: 120, muscleGroup: 'back' },
        { name: 'Dumbbell Press', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'chest' },
        { name: 'Lunges', sets: 3, reps: '10 each', restSeconds: 60, muscleGroup: 'legs' },
        { name: 'Lat Pulldown', sets: 3, reps: '10-12', restSeconds: 60, muscleGroup: 'back' },
        { name: 'Lateral Raises', sets: 3, reps: '15', restSeconds: 30, muscleGroup: 'shoulders' },
        { name: 'Ab Wheel', sets: 3, reps: '10', restSeconds: 45, muscleGroup: 'core' },
      ],
    },
  },
  improve_fitness: {
    'Strength Circuit': {
      muscleGroups: ['full body'],
      exercises: [
        { name: 'Kettlebell Swings', sets: 4, reps: '15', restSeconds: 30, muscleGroup: 'full body' },
        { name: 'Push-ups', sets: 3, reps: '15-20', restSeconds: 30, muscleGroup: 'chest' },
        { name: 'Goblet Squats', sets: 3, reps: '15', restSeconds: 30, muscleGroup: 'legs' },
        { name: 'Pull-ups / Rows', sets: 3, reps: '10-12', restSeconds: 30, muscleGroup: 'back' },
        { name: 'Box Jumps', sets: 3, reps: '10', restSeconds: 30, muscleGroup: 'legs' },
        { name: 'Plank Hold', sets: 3, reps: '60 sec', restSeconds: 30, muscleGroup: 'core' },
      ],
    },
    'Cardio & Core': {
      muscleGroups: ['cardio', 'core'],
      exercises: [
        { name: 'Treadmill Intervals', sets: 6, reps: '1 min sprint / 1 min rest', restSeconds: 60, muscleGroup: 'cardio' },
        { name: 'Battle Ropes', sets: 4, reps: '30 sec', restSeconds: 30, muscleGroup: 'cardio' },
        { name: 'Hanging Leg Raises', sets: 3, reps: '12', restSeconds: 45, muscleGroup: 'core' },
        { name: 'Russian Twists', sets: 3, reps: '20 each', restSeconds: 30, muscleGroup: 'core' },
        { name: 'Dead Bugs', sets: 3, reps: '12 each', restSeconds: 30, muscleGroup: 'core' },
      ],
    },
  },
};

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

@Injectable()
export class WorkoutService {
  private readonly logger = new Logger(WorkoutService.name);

  constructor(
    @InjectModel(WorkoutPlan.name) private planModel: Model<WorkoutPlanDocument>,
    @InjectModel(WorkoutLog.name) private logModel: Model<WorkoutLogDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private configService: ConfigService,
  ) {}

  async generateWeeklyPlan(userId: string, prefs: WorkoutPrefs) {
    // Delete existing plans
    await this.planModel.deleteMany({ userId: new Types.ObjectId(userId) });

    const goalTemplates = WORKOUT_TEMPLATES[prefs.goal as keyof typeof WORKOUT_TEMPLATES]
      || WORKOUT_TEMPLATES.maintain_weight;
    const templates = goalTemplates as Record<string, { muscleGroups: string[]; exercises: any[] }>;
    const workoutNames = Object.keys(templates);

    const freqMap: Record<string, number> = { '2-3': 3, '3-4': 4, '4-5': 5, '5-6': 6 };
    const daysPerWeek = freqMap[prefs.workoutFrequency] || 4;

    const plans = [];
    let workoutIdx = 0;

    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
      if (workoutIdx < daysPerWeek) {
        // Spread workouts evenly across the week
        const daySpacing = Math.floor(7 / daysPerWeek);
        if (dayIdx % daySpacing === 0 || (dayIdx === 6 && workoutIdx < daysPerWeek)) {
          const name = workoutNames[workoutIdx % workoutNames.length];
          const template = templates[name];

          const plan = await this.planModel.create({
            userId: new Types.ObjectId(userId),
            name,
            dayOfWeek: DAYS_OF_WEEK[dayIdx],
            exercises: template.exercises,
            estimatedDuration: Math.round(template.exercises.length * 8 + 5),
            muscleGroups: template.muscleGroups,
          });
          plans.push(plan);
          workoutIdx++;
        }
      }
    }

    this.logger.log(`Generated ${plans.length} workout plans for user ${userId}`);
    return plans;
  }

  async getTodayWorkout(userId: string) {
    const dayOfWeek = DAYS_OF_WEEK[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
    return this.planModel.findOne({
      userId: new Types.ObjectId(userId),
      dayOfWeek,
    });
  }

  async getWeekPlan(userId: string) {
    return this.planModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ dayOfWeek: 1 });
  }

  async completeWorkout(
    userId: string,
    workoutId: string,
    completedSets: Record<string, number>,
  ) {
    const plan = await this.planModel.findOne({
      _id: workoutId,
      userId: new Types.ObjectId(userId),
    });

    return this.logModel.create({
      userId: new Types.ObjectId(userId),
      workoutPlanId: plan?._id,
      workoutName: plan?.name || 'Custom Workout',
      completedSets,
      date: new Date(),
    });
  }

  async isTodayWorkoutCompleted(userId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const log = await this.logModel.findOne({
      userId: new Types.ObjectId(userId),
      date: { $gte: startOfDay, $lte: endOfDay },
    });

    return !!log;
  }

  async regenerateWeeklyPlan(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new Error('User not found');

    const prefs: WorkoutPrefs = {
      goal: user.goal || 'maintain_weight',
      workoutFrequency: user.workoutFrequency || '3-4',
      activityLevel: user.activityLevel || 'moderately_active',
    };

    return this.generateWeeklyPlan(userId, prefs);
  }

  async swapDayWorkout(userId: string, dayOfWeek: string) {
    const existingPlan = await this.planModel.findOne({
      userId: new Types.ObjectId(userId),
      dayOfWeek: { $regex: new RegExp(`^${dayOfWeek}$`, 'i') },
    });

    if (!existingPlan) {
      return { message: 'No workout found for this day' };
    }

    // Get user prefs to determine goal templates
    const user = await this.userModel.findById(userId);
    const goal = user?.goal || 'maintain_weight';
    const goalTemplates = WORKOUT_TEMPLATES[goal as keyof typeof WORKOUT_TEMPLATES]
      || WORKOUT_TEMPLATES.maintain_weight;
    const templates = goalTemplates as Record<string, { muscleGroups: string[]; exercises: any[] }>;
    const workoutNames = Object.keys(templates);

    // Pick a different workout than the current one
    const currentName = existingPlan.name;
    const otherNames = workoutNames.filter(n => n !== currentName);
    const newName = otherNames.length > 0
      ? otherNames[Math.floor(Math.random() * otherNames.length)]
      : workoutNames[0];
    const template = templates[newName];

    existingPlan.name = newName;
    existingPlan.exercises = template.exercises as any;
    existingPlan.muscleGroups = template.muscleGroups;
    existingPlan.estimatedDuration = Math.round(template.exercises.length * 8 + 5);
    await existingPlan.save();

    this.logger.log(`Swapped workout for ${dayOfWeek}: ${currentName} -> ${newName}`);
    return existingPlan;
  }
}
