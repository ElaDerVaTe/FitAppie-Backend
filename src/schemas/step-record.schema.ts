import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type StepRecordDocument = StepRecord & Document;

@Schema({ timestamps: true })
export class StepRecord {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  steps: number;

  @Prop({ default: 0 })
  distance: number; // km

  @Prop({ default: 0 })
  caloriesBurned: number;

  @Prop({ default: () => new Date() })
  date: Date;

  @Prop({ default: 'health_app' })
  source: string; // 'health_app' | 'manual'
}

export const StepRecordSchema = SchemaFactory.createForClass(StepRecord);
