import { binarySearchConceptCard } from './binarySearch.ts';
import { osCpuSchedulingConceptCard } from './osCpuScheduling.ts';
import { osVirtualMemoryConceptCard } from './osVirtualMemory.ts';
import { recursionConceptCard } from './recursionBaseCase.ts';
import { twoPointersConceptCard } from './twoPointers.ts';
import type { ConceptCard, PublicConceptCard } from '../types/tutoring.ts';

const builtInCards: ConceptCard[] = [
  binarySearchConceptCard,
  twoPointersConceptCard,
  recursionConceptCard,
  osCpuSchedulingConceptCard,
  osVirtualMemoryConceptCard,
];

const builtInIds = new Set(builtInCards.map((c) => c.id));
const conceptCardMap = new Map<string, ConceptCard>(
  builtInCards.map((card) => [card.id, card]),
);

export function isBuiltInConceptCard(cardId: string): boolean {
  return builtInIds.has(cardId);
}

export function getConceptCardById(cardId: string): ConceptCard | null {
  return conceptCardMap.get(cardId) ?? null;
}

export function listPublicConceptCards(): PublicConceptCard[] {
  return Array.from(conceptCardMap.values()).map(toPublicConceptCard);
}

export function listAllConceptCardsForAdmin(): Array<ConceptCard & { isBuiltIn: boolean }> {
  return Array.from(conceptCardMap.values()).map((card) => ({
    ...card,
    isBuiltIn: builtInIds.has(card.id),
  }));
}

export function upsertConceptCard(card: ConceptCard): ConceptCard {
  conceptCardMap.set(card.id, card);
  return card;
}

export function deleteCustomConceptCard(cardId: string): boolean {
  if (builtInIds.has(cardId)) {
    return false;
  }
  return conceptCardMap.delete(cardId);
}

export function toPublicConceptCard(card: ConceptCard): PublicConceptCard {
  return {
    id: card.id,
    title: card.title,
    topic: card.topic,
    difficulty: card.difficulty,
    estimatedMinutes: card.estimatedMinutes,
    learningObjective: card.learningObjective,
    learningNotes: card.learningNotes,
    practiceProblem: card.practiceProblem,
    evaluationCheckpoints: card.evaluationCheckpoints,
    codingExtension: {
      title: card.codingExtension.title,
      prompt: card.codingExtension.prompt,
      starterSnippet: card.codingExtension.starterSnippet,
      keyInvariantNotes: card.codingExtension.keyInvariantNotes,
    },
    isBuiltIn: builtInIds.has(card.id),
  };
}
