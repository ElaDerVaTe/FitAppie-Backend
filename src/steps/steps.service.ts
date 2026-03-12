import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { StepRecord, StepRecordDocument } from '../schemas/step-record.schema';

@Injectable()
export class StepsService {
  constructor(
    @InjectModel(StepRecord.name) private stepModel: Model<StepRecordDocument>,
  ) {}

  async syncSteps(userId: string, steps: number, distance: number, caloriesBurned: number, source = 'health_app') {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Upsert today's record
    return this.stepModel.findOneAndUpdate(
      {
        userId: new Types.ObjectId(userId),
        date: { $gte: startOfDay, $lte: endOfDay },
      },
      {
        userId: new Types.ObjectId(userId),
        steps,
        distance,
        caloriesBurned,
        source,
        date: new Date(),
      },
      { upsert: true, new: true },
    );
  }

  async getTodaySteps(userId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const record = await this.stepModel.findOne({
      userId: new Types.ObjectId(userId),
      date: { $gte: startOfDay, $lte: endOfDay },
    });

    return record || { steps: 0, distance: 0, caloriesBurned: 0 };
  }

  async getWeekHistory(userId: string) {
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - 6);
    startOfWeek.setHours(0, 0, 0, 0);

    const records = await this.stepModel.find({
      userId: new Types.ObjectId(userId),
      date: { $gte: startOfWeek, $lte: endOfDay },
    }).sort({ date: 1 });

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const history = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const record = records.find((r) => {
        const rDate = new Date(r.date);
        rDate.setHours(0, 0, 0, 0);
        return rDate.getTime() === date.getTime();
      });

      history.push({
        day: days[date.getDay()],
        steps: record?.steps || 0,
      });
    }

    return history;
  }

  async getStepsForDate(userId: string, date: Date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const record = await this.stepModel.findOne({
      userId: new Types.ObjectId(userId),
      date: { $gte: startOfDay, $lte: endOfDay },
    });

    return record?.steps || 0;
  }
}
