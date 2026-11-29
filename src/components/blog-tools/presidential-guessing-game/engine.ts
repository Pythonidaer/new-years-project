/*
 * Guessing logic adapted from the Presidential Guessing Game.
 * Copyright (c) 2021 Jonathan M. Hammond
 * MIT License: docs/migrations/presidential-guessing-game/LICENSE
 *
 * The selected reference name is never an input. Callers pass the roster,
 * the letters still available, and how many questions are left.
 */

import type { President } from "./presidents";

export const QUESTION_LIMIT = 6;

export const ALPHABET = [..."abcdefghijklmnopqrstuvwxyz"];

type SharedSession = {
  candidates: readonly President[];
  availableLetters: readonly string[];
  questionsAsked: number;
  questionLimit: number;
};

export type AskingSession = SharedSession & {
  phase: "asking";
  currentLetter: string;
};

export type GuessSession = SharedSession & {
  phase: "guess";
  currentLetter: null;
};

export type InconsistentSession = SharedSession & {
  phase: "inconsistent";
  currentLetter: null;
};

export type GameSession = AskingSession | GuessSession | InconsistentSession;

export type SessionDescription = {
  progress: string;
  question: string;
  remaining: string;
};

type PendingAnswer = {
  letter: string;
  answerIsYes: boolean;
};

export type ContinueInput = {
  candidates: readonly President[];
  availableLetters: readonly string[];
  questionsAsked: number;
  questionLimit: number;
  pendingAnswer?: PendingAnswer;
};

type LetterChoice = {
  worstCase: number;
  letter: string | null;
};

type Solver = (
  _currentCandidates: readonly President[],
  _currentLetters: readonly string[],
  _questionsLeft: number,
) => LetterChoice;

function filteredCandidates(
  candidates: readonly President[],
  pending: PendingAnswer | undefined,
): readonly President[] {
  if (!pending) return candidates;
  return candidates.filter(
    (candidate) => candidate.searchName.includes(pending.letter) === pending.answerIsYes,
  );
}

function lettersAfterAnswer(
  letters: readonly string[],
  pending: PendingAnswer | undefined,
): readonly string[] {
  if (!pending) return letters;
  return letters.filter((letter) => letter !== pending.letter);
}

function finishGuess(input: ContinueInput, candidates: readonly President[], letters: readonly string[]): GuessSession {
  return {
    phase: "guess",
    candidates,
    availableLetters: letters,
    currentLetter: null,
    questionsAsked: input.questionsAsked,
    questionLimit: input.questionLimit,
  };
}

function inconsistentSession(
  input: ContinueInput,
  letters: readonly string[],
): InconsistentSession {
  return {
    phase: "inconsistent",
    candidates: [],
    availableLetters: letters,
    currentLetter: null,
    questionsAsked: input.questionsAsked,
    questionLimit: input.questionLimit,
  };
}

function readyToGuess(candidates: readonly President[], questionsAsked: number, questionLimit: number): boolean {
  return candidates.length <= 1 || questionsAsked === questionLimit;
}

function askOrFinish(
  input: ContinueInput,
  candidates: readonly President[],
  letters: readonly string[],
): GameSession {
  if (readyToGuess(candidates, input.questionsAsked, input.questionLimit)) {
    return finishGuess(input, candidates, letters);
  }

  const questionsLeft = input.questionLimit - input.questionsAsked;
  const letter = chooseBestLetter(candidates, letters, questionsLeft);
  if (!letter) return finishGuess(input, candidates, letters);

  return {
    phase: "asking",
    candidates,
    availableLetters: letters,
    currentLetter: letter,
    questionsAsked: input.questionsAsked + 1,
    questionLimit: input.questionLimit,
  };
}

export function continueSession(input: ContinueInput): GameSession {
  const pending = input.pendingAnswer;
  const candidates = filteredCandidates(input.candidates, pending);
  const letters = lettersAfterAnswer(input.availableLetters, pending);

  if (pending && candidates.length === 0) {
    return inconsistentSession(input, letters);
  }

  return askOrFinish(input, candidates, letters);
}

export function startSession(
  presidents: readonly President[],
  questionLimit: number,
): GameSession {
  return continueSession({
    candidates: presidents,
    availableLetters: ALPHABET,
    questionsAsked: 0,
    questionLimit,
  });
}

export function answerSession(session: GameSession, answerIsYes: boolean): GameSession {
  if (session.phase !== "asking") return session;
  return continueSession({
    candidates: session.candidates,
    availableLetters: session.availableLetters,
    questionsAsked: session.questionsAsked,
    questionLimit: session.questionLimit,
    pendingAnswer: {
      letter: session.currentLetter,
      answerIsYes,
    },
  });
}

function choiceKey(
  questionsLeft: number,
  candidates: readonly President[],
  letters: readonly string[],
): string {
  const ids = candidates.map((candidate) => candidate.id).join(",");
  return `${questionsLeft}|${ids}|${letters.join("")}`;
}

function theoreticalBest(candidateCount: number, questionsLeft: number): number {
  return Math.ceil(candidateCount / (2 ** questionsLeft));
}

function worstCaseForLetter(
  candidates: readonly President[],
  letters: readonly string[],
  letter: string,
  questionsLeft: number,
  solve: Solver,
): number | null {
  const yes = candidates.filter((candidate) => candidate.searchName.includes(letter));
  const no = candidates.filter((candidate) => !candidate.searchName.includes(letter));
  if (yes.length === 0 || no.length === 0) return null;

  const nextLetters = letters.filter((item) => item !== letter);
  const yesCase = solve(yes, nextLetters, questionsLeft - 1).worstCase;
  const noCase = solve(no, nextLetters, questionsLeft - 1).worstCase;
  return Math.max(yesCase, noCase);
}

function searchLetters(
  candidates: readonly President[],
  letters: readonly string[],
  questionsLeft: number,
  solve: Solver,
): LetterChoice {
  const bestPossible = theoreticalBest(candidates.length, questionsLeft);
  let best: LetterChoice = { worstCase: candidates.length, letter: null };

  for (let index = 0; index < letters.length; index += 1) {
    const letter = letters[index];
    const worstCase = worstCaseForLetter(candidates, letters, letter, questionsLeft, solve);
    if (worstCase !== null && worstCase < best.worstCase) {
      best = { worstCase, letter };
    }
    if (best.worstCase === bestPossible) break;
  }

  return best;
}

function solveGroup(
  candidates: readonly President[],
  letters: readonly string[],
  questionsLeft: number,
  memo: Map<string, LetterChoice>,
  solve: Solver,
): LetterChoice {
  if (questionsLeft === 0 || candidates.length <= 1) {
    return { worstCase: candidates.length, letter: null };
  }

  const key = choiceKey(questionsLeft, candidates, letters);
  const cached = memo.get(key);
  if (cached) return cached;

  const best = searchLetters(candidates, letters, questionsLeft, solve);
  memo.set(key, best);
  return best;
}

export function chooseBestLetter(
  candidateSet: readonly President[],
  letters: readonly string[],
  depth: number,
): string | null {
  const memo = new Map<string, LetterChoice>();

  const solve: Solver = (currentCandidates, currentLetters, questionsLeft) => (
    solveGroup(currentCandidates, currentLetters, questionsLeft, memo, solve)
  );

  return solve(candidateSet, letters, depth).letter;
}

function countNoun(count: number): string {
  if (count === 1) return "president";
  return "presidents";
}

function describeQuestion(session: AskingSession): SessionDescription {
  const count = session.candidates.length;
  const letter = session.currentLetter.toUpperCase();
  return {
    progress: `Question ${session.questionsAsked} of ${session.questionLimit}`,
    question: `Does the full name contain the letter “${letter}”?`,
    remaining: `${count} possible ${countNoun(count)} remain.`,
  };
}

function guessQuestion(candidates: readonly President[]): string {
  const guess = candidates[0];
  if (!guess) return "I could not find a matching president.";
  return `Did you choose ${guess.displayName}?`;
}

function guessRemaining(count: number): string {
  if (count > 1) return `Your answers left ${count} possible presidents.`;
  return "";
}

function describeGuess(session: GuessSession): SessionDescription {
  return {
    progress: "My guess",
    question: guessQuestion(session.candidates),
    remaining: guessRemaining(session.candidates.length),
  };
}

export function describeSession(session: GameSession): SessionDescription {
  if (session.phase === "inconsistent") {
    return {
      progress: "No match",
      question: "Those answers do not match any name in the list.",
      remaining: "Check the full spelling and try again.",
    };
  }
  if (session.phase === "guess") return describeGuess(session);
  return describeQuestion(session);
}

export const CORRECT_RESULT = "Success! The decision tree found your president.";

export const INCORRECT_RESULT = "You win! Double-check that every answer included the middle name and suffix.";
