import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model, Types } from 'mongoose';
import { Meal, MealDocument } from '../schemas/meal.schema';
import { WaterEntry, WaterEntryDocument } from '../schemas/water-entry.schema';

@Injectable()
export class CaloriesService {
  private readonly logger = new Logger(CaloriesService.name);

  constructor(
    @InjectModel(Meal.name) private mealModel: Model<MealDocument>,
    @InjectModel(WaterEntry.name) private waterModel: Model<WaterEntryDocument>,
    private configService: ConfigService,
  ) {}

  async addMeal(userId: string, data: Partial<Meal>) {
    return this.mealModel.create({
      ...data,
      userId: new Types.ObjectId(userId),
      date: new Date(),
    });
  }

  async getTodayMeals(userId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    return this.mealModel.find({
      userId: new Types.ObjectId(userId),
      date: { $gte: startOfDay, $lte: endOfDay },
    }).sort({ date: 1 });
  }

  async deleteMeal(userId: string, mealId: string) {
    return this.mealModel.findOneAndDelete({
      _id: mealId,
      userId: new Types.ObjectId(userId),
    });
  }

  async addWater(userId: string, amount: number) {
    return this.waterModel.create({
      userId: new Types.ObjectId(userId),
      amount,
      date: new Date(),
    });
  }

  async getTodayWater(userId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    return this.waterModel.find({
      userId: new Types.ObjectId(userId),
      date: { $gte: startOfDay, $lte: endOfDay },
    }).sort({ date: 1 });
  }

  async getTodayCalorieSummary(userId: string) {
    const meals = await this.getTodayMeals(userId);
    const water = await this.getTodayWater(userId);

    return {
      totalCalories: meals.reduce((sum, m) => sum + m.calories, 0),
      totalProtein: meals.reduce((sum, m) => sum + m.protein, 0),
      totalCarbs: meals.reduce((sum, m) => sum + m.carbs, 0),
      totalFat: meals.reduce((sum, m) => sum + m.fat, 0),
      totalWater: water.reduce((sum, w) => sum + w.amount, 0),
      mealsCount: meals.length,
    };
  }

  /**
   * Analyzes a food photo using OpenAI Vision API and returns estimated macros.
   * Falls back to a default estimate if no API key or analysis fails.
   */
  async analyzePhotoWithAI(imageBase64: string): Promise<{
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    confidence: string;
  }> {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey || apiKey === 'your-openai-api-key-here') {
      this.logger.warn('No OpenAI API key configured, returning default estimate');
      return {
        name: 'Unknown Meal',
        calories: 350,
        protein: 20,
        carbs: 40,
        fat: 12,
        confidence: 'low',
      };
    }

    try {
      const OpenAI = (await import('openai')).default;
      const openai = new OpenAI({ apiKey });

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are a nutrition analysis AI. Analyze the food in the image and estimate its nutritional content. Return ONLY a JSON object with exactly these fields: {"name": "meal name", "calories": number, "protein": number (grams), "carbs": number (grams), "fat": number (grams), "confidence": "low"|"medium"|"high"}. Be as accurate as possible. If you cannot identify the food, make your best estimate.`,
          },
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                  detail: 'low',
                },
              },
              {
                type: 'text',
                text: 'Analyze this food image and estimate its nutritional content (calories, protein, carbs, fat). Return JSON only.',
              },
            ],
          },
        ],
        max_tokens: 200,
        temperature: 0.3,
      });

      const text = response.choices[0]?.message?.content || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        this.logger.log(`Food analysis: ${parsed.name} - ${parsed.calories} kcal`);
        return {
          name: parsed.name || 'Unknown Meal',
          calories: parsed.calories || 350,
          protein: parsed.protein || 20,
          carbs: parsed.carbs || 40,
          fat: parsed.fat || 12,
          confidence: parsed.confidence || 'medium',
        };
      }
    } catch (error) {
      this.logger.error('Food photo analysis failed:', error);
    }

    return {
      name: 'Unknown Meal',
      calories: 350,
      protein: 20,
      carbs: 40,
      fat: 12,
      confidence: 'low',
    };
  }
}
