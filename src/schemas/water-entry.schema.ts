import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type WaterEntryDocument = WaterEntry & Document;

@Schema({ timestamps: true })
export class WaterEntry {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  amount: number; // in ml

  @Prop({ default: () => new Date() })
  date: Date;
}

export const WaterEntrySchema = SchemaFactory.createForClass(WaterEntry);
