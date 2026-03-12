import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type WorkoutPlanDocument = WorkoutPlan & Document;

@Schema()
export class Exercise {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  sets: number;

  @Prop({ required: true })
  reps: string;

  @Prop({ default: 60 })
  restSeconds: number;

  @Prop()
  muscleGroup: string;
}

export const ExerciseSchema = SchemaFactory.createForClass(Exercise);

@Schema({ timestamps: true })
export class WorkoutPlan {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  dayOfWeek: string;

  @Prop({ type: [ExerciseSchema], default: [] })
  exercises: Exercise[];

  @Prop({ default: 45 })
  estimatedDuration: number;

  @Prop({ type: [String], default: [] })
  muscleGroups: string[];
}

export const WorkoutPlanSchema = SchemaFactory.createForClass(WorkoutPlan);
