import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop()
  gender: string;

  @Prop()
  age: number;

  @Prop()
  height: number;

  @Prop()
  weight: number;

  @Prop()
  activityLevel: string;

  @Prop()
  goal: string;

  @Prop()
  targetWeight: number;

  @Prop()
  workoutFrequency: string;

  @Prop({ default: false })
  profileCompleted: boolean;

  @Prop({ type: Object })
  plan: {
    dailyCalories: number;
    dailyWaterLiters: number;
    dailySteps: number;
    workoutsPerWeek: number;
    macros: {
      protein: number;
      carbs: number;
      fat: number;
    };
  };

  @Prop({ default: 0 })
  streak: number;

  @Prop()
  lastActiveDate: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
