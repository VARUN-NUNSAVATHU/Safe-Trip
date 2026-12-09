import { GoogleGenAI } from '@google/genai';
import { ENV } from '../config/env.js';
import { cacheService } from '../services/cacheService.js';

export interface SafetyDocument {
  id: string;
  category: string;
  keywords: string[];
  content: string;
  embedding?: number[];
}

export interface RetrievedSafetyDoc extends SafetyDocument {
  similarity: number;
  retrievalMode: 'gemini-embedding' | 'dense-cosine-vector';
}

const SAFETY_KNOWLEDGE_BASE: SafetyDocument[] = [
  {
    id: 'kb_night_commute',
    category: 'Night Travel',
    keywords: ['night', 'late', 'dark', 'evening', 'solo', 'midnight', 'pm', 'am'],
    content:
      'For commutes past 9:00 PM: share live GPS tracker with family contacts, keep phone battery above 30%, avoid unlit shortcuts, and prefer main arterial roads.',
  },
  {
    id: 'kb_monsoon_travel',
    category: 'Weather Hazard',
    keywords: ['rain', 'monsoon', 'storm', 'flood', 'slick', 'puddle', 'waterlogging', 'fog', 'wind'],
    content:
      'During rain or low-visibility weather: increase vehicle braking distance by 2.5x, avoid submerged underpasses, switch on low-beam headlights, and anticipate transit delays.',
  },
  {
    id: 'kb_highway_transit',
    category: 'Highway & Inter-city',
    keywords: ['highway', 'intercity', 'toll', 'bypass', 'expressway', 'car', 'speed', 'long'],
    content:
      'On arterial highways (>20 km): verify fuel and tire pressure before departure, stay in center lanes, take rest stops every 90 minutes, and note highway SOS helpline 1033.',
  },
  {
    id: 'kb_campus_safety',
    category: 'University & Campus',
    keywords: ['college', 'campus', 'hostel', 'university', 'library', 'gate', 'student'],
    content:
      'Campus perimeter safety: enter through illuminated security gates, confirm hostel curfew windows, and keep campus patrol speed-dial accessible.',
  },
  {
    id: 'kb_pedestrian_walking',
    category: 'Pedestrian Safety',
    keywords: ['walk', 'walking', 'foot', 'pedestrian', 'sidewalk', 'alley'],
    content:
      'When walking: face oncoming traffic on roads without sidewalks, keep one ear free from headphones for situational awareness, and stay in populated zones.',
  },
  {
    id: 'kb_two_wheeler',
    category: 'Two-Wheeler & Bicycle',
    keywords: ['bike', 'bicycle', 'scooter', 'motorcycle', 'helmet', 'two-wheeler'],
    content:
      'For two-wheeler and bicycle transit: wear a certified helmet and reflective gear after dusk, avoid blind spots near heavy vehicles, and secure phone mounts.',
  },
  {
    id: 'kb_public_transit',
    category: 'Public Transit',
    keywords: ['bus', 'metro', 'train', 'station', 'transit', 'railway', 'stop'],
    content:
      'On buses and metro: sit near the driver or populated carriages during off-peak hours, verify last-mile transport before alighting, and pre-arm arrival alerts.',
  },
  {
    id: 'kb_accessible_transit',
    category: 'Mobility & Step-Free Access',
    keywords: [
      'wheelchair',
      'step-free',
      'accessible',
      'accessibility',
      'ramp',
      'elevator',
      'curb',
      'disability',
      'assistive',
      'mobility',
    ],
    content:
      'For step-free and assistive travel: prioritize level-boarding transit bays and curb-cut crossings, verify elevator status at major junctions, allow 25% extra transfer buffer time, and keep spoken or visual arrival alerts active.',
  },
];

const VECTOR_DIM = 64;

/**
 * Deterministic 64-D L2-normalized semantic trigram + keyword embedding vector.
 * Ensures genuine cosine-similarity vector math works deterministically even without external API keys.
 */
export function computeDeterministicEmbedding(text: string): number[] {
  const vec = new Array<number>(VECTOR_DIM).fill(0);
  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const tokens = clean.split(/\s+/).filter(Boolean);

  for (const token of tokens) {
    // Hash whole word & character trigrams into 64-D semantic space
    const grams = [token];
    for (let i = 0; i <= token.length - 3; i++) {
      grams.push(token.slice(i, i + 3));
    }
    for (const g of grams) {
      let hash = 2166136261;
      for (let i = 0; i < g.length; i++) {
        hash ^= g.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      const idx = Math.abs(hash) % VECTOR_DIM;
      vec[idx] += g === token ? 2.0 : 0.7;
    }
  }

  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

// Pre-compute local embeddings for the knowledge base
const INDEXED_KB = SAFETY_KNOWLEDGE_BASE.map((doc) => ({
  ...doc,
  embedding: computeDeterministicEmbedding(`${doc.category} ${doc.keywords.join(' ')} ${doc.content}`),
}));

async function getGeminiEmbedding(text: string): Promise<number[] | null> {
  if (!ENV.GEMINI_API_KEY) return null;
  const cacheKey = `emb:${Buffer.from(text.slice(0, 120)).toString('base64')}`;

  return cacheService.remember(cacheKey, 3600, async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: ENV.GEMINI_API_KEY });
      const res: any = await ai.models.embedContent({
        model: ENV.GEMINI_EMBEDDING_MODEL,
        contents: text,
      });
      const values = res?.embedding?.values || res?.embeddings?.[0]?.values;
      return Array.isArray(values) ? values : null;
    } catch {
      return null;
    }
  });
}

/**
 * Semantic Vector RAG Retrieval:
 * Computes dense cosine similarity between query embedding and safety playbooks.
 */
export async function retrieveSafetyKnowledge(query: string, topK = 2): Promise<RetrievedSafetyDoc[]> {
  const queryVecLocal = computeDeterministicEmbedding(query);
  let retrievalMode: RetrievedSafetyDoc['retrievalMode'] = 'dense-cosine-vector';
  let queryVecGemini: number[] | null = null;

  if (ENV.GEMINI_API_KEY) {
    queryVecGemini = await getGeminiEmbedding(query);
    if (queryVecGemini) {
      retrievalMode = 'gemini-embedding';
    }
  }

  const scored: RetrievedSafetyDoc[] = await Promise.all(
    INDEXED_KB.map(async (doc) => {
      let sim = cosineSimilarity(queryVecLocal, doc.embedding!);

      if (queryVecGemini) {
        const docGemVec = await getGeminiEmbedding(`${doc.category}: ${doc.content}`);
        if (docGemVec) {
          sim = cosineSimilarity(queryVecGemini, docGemVec);
        }
      }

      // Small exact domain keyword boost on top of vector cosine similarity
      const queryLower = query.toLowerCase();
      const kwMatches = doc.keywords.filter((kw) => queryLower.includes(kw)).length;
      const finalScore = Number(Math.min(1, sim + kwMatches * 0.08).toFixed(4));

      return {
        id: doc.id,
        category: doc.category,
        keywords: doc.keywords,
        content: doc.content,
        similarity: finalScore,
        retrievalMode,
      };
    })
  );

  return scored.sort((a, b) => b.similarity - a.similarity).slice(0, Math.max(1, topK));
}
