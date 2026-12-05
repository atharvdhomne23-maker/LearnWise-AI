import { binarySearchConceptCard } from './binarySearch.ts';
import type { ConceptCard, PublicConceptCard } from '../types/tutoring.ts';

const conceptCardMap = new Map<string, ConceptCard>([
  [binarySearchConceptCard.id, binarySearchConceptCard],
]);

export function getConceptCardById(cardId: string): ConceptCard | null {
  return conceptCardMap.get(cardId) ?? null;
}

export function listPublicConceptCards(): PublicConceptCard[] {
  return Array.from(conceptCardMap.values()).map(toPublicConceptCard);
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
  };
}
