import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type WorkoutLogDocument = WorkoutLog & Document;

@Schema({ timestamps: true })
export class WorkoutLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'WorkoutPlan' })
  workoutPlanId: Types.ObjectId;

  @Prop()
  workoutName: string;

  @Prop({ type: Object })
  completedSets: Record<string, number>;

  @Prop()
  durationMinutes: number;

  @Prop({ default: () => new Date() })
  date: Date;
}

export const WorkoutLogSchema = SchemaFactory.createForClass(WorkoutLog);
