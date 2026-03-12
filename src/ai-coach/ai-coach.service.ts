import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface UserProfile {
  gender: string;
  age: number;
  height: number; // cm
  weight: number; // kg
  activityLevel: string;
  goal: string;
  targetWeight?: number;
  workoutFrequency: string;
}

export interface FitnessPlan {
  dailyCalories: number;
  dailyWaterLiters: number;
  dailySteps: number;
  workoutsPerWeek: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
}

@Injectable()
export class AiCoachService {
  private readonly logger = new Logger(AiCoachService.name);

  constructor(private configService: ConfigService) {}

  /**
   * Generates a personalized fitness plan using science-based formulas.
   * Uses the Mifflin-St Jeor equation for BMR, then applies activity and goal multipliers.
   * If OpenAI API key is configured, it will enhance with AI suggestions.
   */
  async generatePlan(profile: UserProfile): Promise<FitnessPlan> {
    // Step 1: Calculate BMR using Mifflin-St Jeor equation
    let bmr: number;
    if (profile.gender === 'Male') {
      bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + 5;
    } else {
      bmr = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age - 161;
    }

    // Step 2: Apply activity multiplier for TDEE
    const activityMultipliers: Record<string, number> = {
      sedentary: 1.2,
      lightly_active: 1.375,
      moderately_active: 1.55,
      very_active: 1.725,
      extra_active: 1.9,
    };
    const tdee = Math.round(bmr * (activityMultipliers[profile.activityLevel] || 1.55));

    // Step 3: Adjust calories based on goal
    let dailyCalories: number;
    switch (profile.goal) {
      case 'lose_weight':
        dailyCalories = Math.round(tdee * 0.80); // 20% deficit
        break;
      case 'gain_muscle':
        dailyCalories = Math.round(tdee * 1.15); // 15% surplus
        break;
      case 'improve_fitness':
        dailyCalories = Math.round(tdee * 1.05); // slight surplus
        break;
      default: // maintain_weight
        dailyCalories = tdee;
    }

    // Step 4: Calculate macros
    const macros = this.calculateMacros(dailyCalories, profile.weight, profile.goal);

    // Step 5: Calculate water intake (based on body weight and activity)
    const baseWater = profile.weight * 0.033; // 33ml per kg
    const activityWaterBonus: Record<string, number> = {
      sedentary: 0,
      lightly_active: 0.3,
      moderately_active: 0.5,
      very_active: 0.7,
      extra_active: 1.0,
    };
    const dailyWaterLiters = Math.round(
      (baseWater + (activityWaterBonus[profile.activityLevel] || 0)) * 10,
    ) / 10;

    // Step 6: Calculate daily steps target
    const stepsMap: Record<string, number> = {
      sedentary: 6000,
      lightly_active: 8000,
      moderately_active: 10000,
      very_active: 12000,
      extra_active: 15000,
    };
    let dailySteps = stepsMap[profile.activityLevel] || 8000;
    if (profile.goal === 'lose_weight') dailySteps += 2000;

    // Step 7: Workout frequency
    const freqMap: Record<string, number> = {
      '2-3': 3,
      '3-4': 4,
      '4-5': 5,
      '5-6': 6,
    };
    const workoutsPerWeek = freqMap[profile.workoutFrequency] || 4;

    const plan: FitnessPlan = {
      dailyCalories,
      dailyWaterLiters,
      dailySteps,
      workoutsPerWeek,
      macros,
    };

    this.logger.log(
      `Generated plan for ${profile.gender}, ${profile.age}y, ${profile.weight}kg: ` +
      `${dailyCalories} kcal, ${dailyWaterLiters}L water, ${dailySteps} steps`,
    );

    // Try to enhance with OpenAI if API key available
    const openAiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (openAiKey && openAiKey !== 'your-openai-api-key-here') {
      try {
        return await this.enhanceWithAI(profile, plan, openAiKey);
      } catch (error) {
        this.logger.warn('OpenAI enhancement failed, using formula-based plan');
      }
    }

    return plan;
  }

  private calculateMacros(
    calories: number,
    weight: number,
    goal: string,
  ): { protein: number; carbs: number; fat: number } {
    let proteinPerKg: number;
    let fatPercentage: number;

    switch (goal) {
      case 'gain_muscle':
        proteinPerKg = 2.2; // High protein for muscle
        fatPercentage = 0.25;
        break;
      case 'lose_weight':
        proteinPerKg = 2.0; // High protein to preserve muscle
        fatPercentage = 0.25;
        break;
      case 'improve_fitness':
        proteinPerKg = 1.8;
        fatPercentage = 0.28;
        break;
      default:
        proteinPerKg = 1.6;
        fatPercentage = 0.30;
    }

    const protein = Math.round(weight * proteinPerKg);
    const fat = Math.round((calories * fatPercentage) / 9);
    const remainingCalories = calories - protein * 4 - fat * 9;
    const carbs = Math.round(Math.max(remainingCalories / 4, 50));

    return { protein, carbs, fat };
  }

  private async enhanceWithAI(
    profile: UserProfile,
    basePlan: FitnessPlan,
    apiKey: string,
  ): Promise<FitnessPlan> {
    const OpenAI = (await import('openai')).default;
    const openai = new OpenAI({ apiKey });

    const prompt = `You are an expert fitness nutritionist. Given this person's profile:
- Gender: ${profile.gender}, Age: ${profile.age}, Height: ${profile.height}cm, Weight: ${profile.weight}kg
- Activity Level: ${profile.activityLevel}
- Goal: ${profile.goal}${profile.targetWeight ? `, Target Weight: ${profile.targetWeight}kg` : ''}
- Workout Frequency: ${profile.workoutFrequency} days/week

Base calculations: ${JSON.stringify(basePlan)}

Refine these numbers if needed. Return ONLY a JSON object with these exact fields:
{"dailyCalories": number, "dailyWaterLiters": number, "dailySteps": number, "workoutsPerWeek": number, "macros": {"protein": number, "carbs": number, "fat": number}}`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 200,
    });

    const text = response.choices[0]?.message?.content || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const enhanced = JSON.parse(jsonMatch[0]);
      return {
        dailyCalories: enhanced.dailyCalories || basePlan.dailyCalories,
        dailyWaterLiters: enhanced.dailyWaterLiters || basePlan.dailyWaterLiters,
        dailySteps: enhanced.dailySteps || basePlan.dailySteps,
        workoutsPerWeek: enhanced.workoutsPerWeek || basePlan.workoutsPerWeek,
        macros: enhanced.macros || basePlan.macros,
      };
    }

    return basePlan;
  }
}
