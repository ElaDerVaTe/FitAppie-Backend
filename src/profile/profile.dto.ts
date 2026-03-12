import { IsString, IsNumber, IsOptional, IsIn } from 'class-validator';

export class CompleteProfileDto {
  @IsString()
  @IsIn(['Male', 'Female'])
  gender: string;

  @IsNumber()
  age: number;

  @IsNumber()
  height: number;

  @IsNumber()
  weight: number;

  @IsString()
  @IsIn(['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active'])
  activityLevel: string;

  @IsString()
  @IsIn(['lose_weight', 'maintain_weight', 'gain_muscle', 'improve_fitness'])
  goal: string;

  @IsOptional()
  @IsNumber()
  targetWeight?: number;

  @IsString()
  workoutFrequency: string;
}
