import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';
import { AiCoachService } from '../ai-coach/ai-coach.service';
import { WorkoutService } from '../workout/workout.service';
import { CompleteProfileDto } from './profile.dto';

@Injectable()
export class ProfileService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private aiCoachService: AiCoachService,
    private workoutService: WorkoutService,
  ) {}

  async completeProfile(userId: string, dto: CompleteProfileDto) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new Error('User not found');

    // Update body data
    user.gender = dto.gender;
    user.age = dto.age;
    user.height = dto.height;
    user.weight = dto.weight;
    user.activityLevel = dto.activityLevel;
    user.goal = dto.goal;
    if (dto.targetWeight !== undefined) user.targetWeight = dto.targetWeight;
    user.workoutFrequency = dto.workoutFrequency;

    // Generate AI-powered plan
    const plan = await this.aiCoachService.generatePlan({
      gender: dto.gender,
      age: dto.age,
      height: dto.height,
      weight: dto.weight,
      activityLevel: dto.activityLevel,
      goal: dto.goal,
      targetWeight: dto.targetWeight,
      workoutFrequency: dto.workoutFrequency,
    });

    user.plan = plan;
    user.profileCompleted = true;
    await user.save();

    // Generate workout routines
    await this.workoutService.generateWeeklyPlan(userId, {
      goal: dto.goal,
      workoutFrequency: dto.workoutFrequency,
      activityLevel: dto.activityLevel,
    });

    return { user: this.sanitize(user), plan };
  }

  private sanitize(user: UserDocument) {
    const obj = user.toObject();
    const { password, __v, ...rest } = obj;
    return rest;
  }
}
