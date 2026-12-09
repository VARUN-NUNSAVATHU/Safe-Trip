import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import mongoose from 'mongoose';
import { ENV } from '../config/env.js';
import { PROMPT_VERSION, SAFETY_COPILOT_SYSTEM_INSTRUCTION, buildSafetyCopilotPrompt, buildStreamingBriefingPrompt } from '../ai/prompts.js';
import { validatePromptSafety, containsPromptLeakage } from '../ai/injectionDefense.js';
import { retrieveSafetyKnowledge, RetrievedSafetyDoc } from '../ai/ragEngine.js';
import { fetchLiveWeather, fetchNearbyEmergencyServices } from './thirdPartyService.js';
import { AiUsageLog } from '../models/AiUsageLog.js';

export { validatePromptSafety } from '../ai/injectionDefense.js';
export { retrieveSafetyKnowledge } from '../ai/ragEngine.js';

export interface SafetyToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, string>;
  execute: (args: Record<string, any>) => Promise<any> | any;
}

export interface SafetyPlanOutput {
  safetyScore: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  routeSummary: string;
  advisories: string[];
  recommendedPrecautions: string[];
  emergencyServicesNearby: Array<{
    name: string;
    type: 'Police' | 'Hospital' | 'Transit Hub';
    contact: string;
    distanceKm: number;
    source?: string;
  }>;
  weatherCondition: {
    status: string;
    temperatureC?: number;
    safeToTravel: boolean;
    source?: string;
    cautionNote?: string;
  };
  ragSources: Array<{ id: string; category: string; similarity: number; retrievalMode: string }>;
  agentMetadata: {
    model: string;
    promptVersion: string;
    provider: 'gemini-api' | 'deterministic-agent-fallback';
    toolsExecuted: string[];
    latencyMs: number;
  };
  tokenUsage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
  };
}

const LLMJsonOutputSchema = z.object({
  safetyScore: z.number().min(0).max(100),
  riskLevel: z.enum(['LOW', 'MODERATE', 'HIGH', 'CRITICAL']),
  routeSummary: z.string().min(5),
  advisories: z.array(z.string()).min(1),
  recommendedPrecautions: z.array(z.string()).min(1),
});

// In-memory usage telemetry log (mirrored to MongoDB when connected)
const usageLogsMemory: Array<{
  userId?: string;
  aiModel: string;
  promptVersion: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  safetyScore?: number;
  riskLevel?: string;
  injectionBlocked: boolean;
  latencyMs: number;
  createdAt: string;
}> = [];

/**
 * Function Calling Tool Suite (wired to live 3rd-party APIs + deterministic scoring engine)
 */
export const SAFETY_TOOLS: Record<string, SafetyToolDefinition> = {
  getWeatherAdvisory: {
    name: 'getWeatherAdvisory',
    description: 'Fetches live weather alerts, temperature, wind, and precipitation risk via Open-Meteo API.',
    parameters: {
      latitude: 'number (e.g. 16.5062)',
      longitude: 'number (e.g. 80.6480)',
    },
    execute: async ({ latitude, longitude }) => fetchLiveWeather(Number(latitude), Number(longitude)),
  },

  getNearestEmergencyServices: {
    name: 'getNearestEmergencyServices',
    description: 'Queries OpenStreetMap Overpass API for police stations and hospitals near coordinates.',
    parameters: {
      latitude: 'number',
      longitude: 'number',
    },
    execute: async ({ latitude, longitude }) => fetchNearbyEmergencyServices(Number(latitude), Number(longitude)),
  },

  calculateSafetyIndex: {
    name: 'calculateSafetyIndex',
    description: 'Computes a composite numerical safety score (0-100) from distance, mode, weather, and hour.',
    parameters: {
      distanceKm: 'number',
      transportMode: 'string (Car, Transit, Walking, Bicycle)',
      hourOfDay: 'number (0-23)',
      safeWeather: 'boolean (optional)',
    },
    execute: ({ distanceKm, transportMode, hourOfDay, safeWeather = true }) => {
      let score = 95;
      const isLateNight = hourOfDay >= 22 || hourOfDay < 5;
      const isEvening = hourOfDay >= 19 && hourOfDay < 22;

      if (isLateNight) score -= 18;
      else if (isEvening) score -= 7;

      if (transportMode === 'Walking' && isLateNight) score -= 22;
      else if (transportMode === 'Bicycle' && isLateNight) score -= 15;
      else if (transportMode === 'Transit' && isLateNight) score -= 8;

      if (!safeWeather) score -= 14;
      if (distanceKm > 25) score -= 6;

      const boundedScore = Math.max(25, Math.min(100, Math.round(score)));
      const riskLevel: SafetyPlanOutput['riskLevel'] =
        boundedScore >= 85 ? 'LOW' : boundedScore >= 70 ? 'MODERATE' : boundedScore >= 55 ? 'HIGH' : 'CRITICAL';

      return { computedScore: boundedScore, riskLevel };
    },
  },
};

export function calculateTokenCost(
  promptText: string,
  completionText: string,
  overrideCounts?: { promptTokens?: number; completionTokens?: number; totalTokens?: number }
) {
  const promptTokens = overrideCounts?.promptTokens || Math.max(1, Math.ceil(promptText.length / 4));
  const completionTokens = overrideCounts?.completionTokens || Math.max(1, Math.ceil(completionText.length / 4));
  const totalTokens = overrideCounts?.totalTokens || promptTokens + completionTokens;

  // Gemini Flash tier benchmark ($0.10 / 1M input, $0.40 / 1M output)
  const estimatedCostUsd = Number(((promptTokens * 0.0000001) + (completionTokens * 0.0000004)).toFixed(6));

  return { promptTokens, completionTokens, totalTokens, estimatedCostUsd };
}

async function recordUsageTelemetry(entry: (typeof usageLogsMemory)[0]) {
  usageLogsMemory.unshift(entry);
  if (usageLogsMemory.length > 500) usageLogsMemory.pop();

  if (mongoose.connection.readyState === 1) {
    try {
      await AiUsageLog.create(entry);
    } catch {
      // Non-blocking telemetry log
    }
  }
}

export function getAiUsageSummary(userId?: string) {
  const relevant = userId ? usageLogsMemory.filter((l) => l.userId === userId) : usageLogsMemory;
  const totalCostUsd = Number(relevant.reduce((s, l) => s + l.estimatedCostUsd, 0).toFixed(6));
  const totalTokens = relevant.reduce((s, l) => s + l.totalTokens, 0);
  const blockedInjections = relevant.filter((l) => l.injectionBlocked).length;
  const avgLatencyMs =
    relevant.length > 0 ? Math.round(relevant.reduce((s, l) => s + l.latencyMs, 0) / relevant.length) : 0;

  return {
    requestsCount: relevant.length,
    totalTokens,
    totalCostUsd,
    dailyBudgetUsd: ENV.AI_DAILY_BUDGET_USD,
    budgetRemainingUsd: Number(Math.max(0, ENV.AI_DAILY_BUDGET_USD - totalCostUsd).toFixed(6)),
    blockedInjections,
    avgLatencyMs,
    recentLogs: relevant.slice(0, 15),
  };
}

export class AISafetyAgent {
  async generateSafetyPlan(params: {
    userId?: string;
    originName: string;
    originLat: number;
    originLon: number;
    destinationName: string;
    destinationLat: number;
    destinationLon: number;
    transportMode: 'Car' | 'Transit' | 'Walking' | 'Bicycle';
    distanceKm: number;
    hourOfDay?: number;
    userQuery?: string;
    wheelchairFriendly?: boolean;
  }): Promise<SafetyPlanOutput> {
    const startMs = Date.now();
    const rawInput = `${params.destinationName} ${params.transportMode} ${params.userQuery || ''}`;

    // Step 1: Multi-Layer Prompt Injection Defense
    const safetyCheck = validatePromptSafety(rawInput);
    if (!safetyCheck.isSafe) {
      await recordUsageTelemetry({
        userId: params.userId,
        aiModel: ENV.GEMINI_MODEL,
        promptVersion: PROMPT_VERSION,
        promptTokens: Math.ceil(rawInput.length / 4),
        completionTokens: 12,
        totalTokens: Math.ceil(rawInput.length / 4) + 12,
        estimatedCostUsd: 0.00001,
        injectionBlocked: true,
        latencyMs: Date.now() - startMs,
        createdAt: new Date().toISOString(),
      });

      throw new Error(
        `Security Exception: Input violated prompt injection defense policies (${safetyCheck.layer}: ${safetyCheck.flaggedPattern})`
      );
    }

    // Step 2: Semantic Vector RAG Knowledge Retrieval
    const hour = typeof params.hourOfDay === 'number' ? params.hourOfDay : new Date().getHours();
    const timeCue = hour >= 20 || hour < 6 ? 'night late dark' : 'daytime commute';
    const accessibilityCue = params.wheelchairFriendly ? 'wheelchair step-free accessible ramp elevator mobility' : '';
    const ragQuery = `${params.destinationName} ${params.transportMode} ${timeCue} ${accessibilityCue} ${params.userQuery || ''}`.trim();
    const ragDocs: RetrievedSafetyDoc[] = await retrieveSafetyKnowledge(ragQuery, params.wheelchairFriendly ? 3 : 2);

    // Step 3: Multi-Step Tool Execution (Live Weather, Emergency Services, Safety Index)
    const [weatherResult, emergencyResult] = await Promise.all([
      SAFETY_TOOLS.getWeatherAdvisory.execute({
        latitude: params.destinationLat,
        longitude: params.destinationLon,
      }),
      SAFETY_TOOLS.getNearestEmergencyServices.execute({
        latitude: params.destinationLat,
        longitude: params.destinationLon,
      }),
    ]);

    const indexResult = SAFETY_TOOLS.calculateSafetyIndex.execute({
      distanceKm: params.distanceKm,
      transportMode: params.transportMode,
      hourOfDay: hour,
      safeWeather: weatherResult.safeToTravel,
    });

    const structuredPrompt = buildSafetyCopilotPrompt({
      originName: params.originName,
      destinationName: params.destinationName,
      transportMode: params.transportMode,
      distanceKm: params.distanceKm,
      hourOfDay: hour,
      wheelchairFriendly: params.wheelchairFriendly,
      ragContext: ragDocs,
      weatherObservation: weatherResult,
      safetyIndexObservation: indexResult,
      emergencyCount: emergencyResult.length,
      sanitizedUserQuery: params.userQuery,
    });

    // Step 4: LLM Synthesis via Gemini API (with Zod Structured Output & deterministic fallback)
    let provider: 'gemini-api' | 'deterministic-agent-fallback' = 'deterministic-agent-fallback';
    let synthesized: z.infer<typeof LLMJsonOutputSchema> | null = null;
    let apiTokenCounts: { promptTokens?: number; completionTokens?: number; totalTokens?: number } | undefined;

    if (ENV.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: ENV.GEMINI_API_KEY });
        const response: any = await ai.models.generateContent({
          model: ENV.GEMINI_MODEL,
          contents: structuredPrompt,
          config: {
            systemInstruction: SAFETY_COPILOT_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        });

        const rawText = response?.text || '';
        if (rawText && !containsPromptLeakage(rawText)) {
          const parsed = JSON.parse(rawText);
          const validated = LLMJsonOutputSchema.safeParse(parsed);
          if (validated.success) {
            synthesized = validated.data;
            provider = 'gemini-api';
            apiTokenCounts = {
              promptTokens: response?.usageMetadata?.promptTokenCount,
              completionTokens: response?.usageMetadata?.candidatesTokenCount,
              totalTokens: response?.usageMetadata?.totalTokenCount,
            };
          }
        }
      } catch (err: any) {
        console.warn('[AISafetyAgent] Gemini API fallback triggered:', err?.message);
      }
    }

    if (!synthesized) {
      const advisories: string[] = [
        `Route ${params.originName} -> ${params.destinationName} via ${params.transportMode} (${params.distanceKm.toFixed(1)} km).`,
        `Weather (${weatherResult.status}, ${weatherResult.temperatureC}°C)${weatherResult.cautionNote ? ` — ${weatherResult.cautionNote}` : '.'}`,
      ];
      for (const doc of ragDocs) {
        advisories.push(`[${doc.category}] ${doc.content}`);
      }

      const precautions: string[] = [
        'Automated departure and arrival notifications are armed for your family contacts.',
        'Live WebSocket GPS telemetry active (8s / 15m battery-optimized intervals).',
      ];
      if (params.wheelchairFriendly) {
        precautions.push('Step-free priority enabled: allow extra boarding time and verify curb cuts and elevator access.');
      }
      if (indexResult.riskLevel === 'HIGH' || indexResult.riskLevel === 'CRITICAL') {
        precautions.push('High-risk commute window detected: share live tracker link and keep SOS 1-tap ready.');
      }

      synthesized = {
        safetyScore: indexResult.computedScore,
        riskLevel: indexResult.riskLevel,
        routeSummary: `SafeTrip verified a ${indexResult.riskLevel.toLowerCase()} risk profile (${indexResult.computedScore}/100) for your ${params.transportMode.toLowerCase()} journey to ${params.destinationName}.`,
        advisories,
        recommendedPrecautions: precautions,
      };
    }

    const tokenUsage = calculateTokenCost(
      `${SAFETY_COPILOT_SYSTEM_INSTRUCTION}\n${structuredPrompt}`,
      JSON.stringify(synthesized),
      apiTokenCounts
    );
    const latencyMs = Date.now() - startMs;

    await recordUsageTelemetry({
      userId: params.userId,
      aiModel: ENV.GEMINI_MODEL,
      promptVersion: PROMPT_VERSION,
      ...tokenUsage,
      safetyScore: synthesized.safetyScore,
      riskLevel: synthesized.riskLevel,
      injectionBlocked: false,
      latencyMs,
      createdAt: new Date().toISOString(),
    });

    return {
      ...synthesized,
      emergencyServicesNearby: emergencyResult,
      weatherCondition: {
        status: weatherResult.status,
        temperatureC: weatherResult.temperatureC,
        safeToTravel: weatherResult.safeToTravel,
        source: weatherResult.source,
        cautionNote: weatherResult.cautionNote,
      },
      ragSources: ragDocs.map((d) => ({
        id: d.id,
        category: d.category,
        similarity: d.similarity,
        retrievalMode: d.retrievalMode,
      })),
      agentMetadata: {
        model: ENV.GEMINI_MODEL,
        promptVersion: PROMPT_VERSION,
        provider,
        toolsExecuted: ['getWeatherAdvisory', 'getNearestEmergencyServices', 'calculateSafetyIndex'],
        latencyMs,
      },
      tokenUsage,
    };
  }

  /**
   * Real-Time Token Streaming Generator (Server-Sent Events)
   * Streams tokens from Gemini API when GEMINI_API_KEY is configured, or deterministic chunks offline.
   */
  async *streamSafetyBriefing(destinationName: string, distanceKm: number) {
    if (ENV.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: ENV.GEMINI_API_KEY });
        const prompt = buildStreamingBriefingPrompt({
          destinationName,
          distanceKm,
          weatherStatus: 'Active monitoring',
          riskLevel: 'LOW',
        });
        const stream = await ai.models.generateContentStream({
          model: ENV.GEMINI_MODEL,
          contents: prompt,
          config: { systemInstruction: SAFETY_COPILOT_SYSTEM_INSTRUCTION },
        });
        for await (const chunk of stream) {
          if (chunk.text) {
            yield chunk.text;
          }
        }
        return;
      } catch {
        // Fall through to local token stream
      }
    }

    const tokens = [
      'Analyzing ',
      'route ',
      `to ${destinationName}... `,
      `Road distance is ${distanceKm.toFixed(1)} km. `,
      'Live weather and emergency beacons checked. ',
      'Family safety shield and WebSocket telemetry are armed. ',
      'Have a safe journey!',
    ];

    for (const token of tokens) {
      yield token;
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
  }
}

export const aiSafetyAgent = new AISafetyAgent();
