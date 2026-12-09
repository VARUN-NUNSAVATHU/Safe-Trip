import mongoose, { Schema, Document } from 'mongoose';

export interface IAiUsageLog extends Document {
  userId?: string;
  userRef?: mongoose.Types.ObjectId;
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
  createdAt: Date;
}

const AiUsageLogSchema: Schema = new Schema(
  {
    userId: { type: String, index: true },
    userRef: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    aiModel: { type: String, required: true },
    promptVersion: { type: String, required: true },
    promptTokens: { type: Number, required: true },
    completionTokens: { type: Number, required: true },
    totalTokens: { type: Number, required: true },
    estimatedCostUsd: { type: Number, required: true },
    safetyScore: { type: Number },
    riskLevel: { type: String },
    injectionBlocked: { type: Boolean, default: false, index: true },
    latencyMs: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AiUsageLogSchema.index({ userId: 1, createdAt: -1 });

export const AiUsageLog = mongoose.model<IAiUsageLog>('AiUsageLog', AiUsageLogSchema);
