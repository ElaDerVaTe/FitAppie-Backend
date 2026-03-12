import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StepsController } from './steps.controller';
import { StepsService } from './steps.service';
import { StepRecord, StepRecordSchema } from '../schemas/step-record.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: StepRecord.name, schema: StepRecordSchema }]),
  ],
  controllers: [StepsController],
  providers: [StepsService],
  exports: [StepsService],
})
export class StepsModule {}
