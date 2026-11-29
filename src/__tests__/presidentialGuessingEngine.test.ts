import { describe, expect, it } from "vitest";
import {
  QUESTION_LIMIT,
  answerSession,
  continueSession,
  describeSession,
  startSession,
  type GameSession,
} from "@/components/blog-tools/presidential-guessing-game/engine";
import {
  PRESIDENTS,
  normalizePresidentialName,
  type President,
} from "@/components/blog-tools/presidential-guessing-game/presidents";
import { truthfulPaths } from "./presidentialGuessingPaths";

function pathFor(session: GameSession, target: President): string {
  const steps: string[] = [];
  let current = session;
  while (current.phase === "asking") {
    const answerIsYes = target.searchName.includes(current.currentLetter);
    steps.push(`${current.currentLetter}${answerIsYes ? "+" : "-"}`);
    current = answerSession(current, answerIsYes);
  }
  return steps.join("");
}

function playTruthfully(target: President): GameSession {
  let session = startSession(PRESIDENTS, QUESTION_LIMIT);
  const asked: string[] = [];

  while (session.phase === "asking") {
    expect(asked).not.toContain(session.currentLetter);
    asked.push(session.currentLetter);
    const answerIsYes = target.searchName.includes(session.currentLetter);
    const next = answerSession(session, answerIsYes);
    const stillIncluded = next.candidates.some((candidate) => candidate.id === target.id);
    expect(stillIncluded).toBe(true);
    session = next;
  }

  expect(asked.length).toBeLessThanOrEqual(QUESTION_LIMIT);
  expect(asked.length).toBeGreaterThan(0);
  return session;
}

describe("presidential name normalization", () => {
  it("drops spaces, punctuation, and case while keeping suffix letters", () => {
    expect(normalizePresidentialName("  John   Adams ")).toBe("johnadams");
    expect(normalizePresidentialName("Ulysses S. Grant")).toBe("ulyssessgrant");
    expect(normalizePresidentialName("Harry S. Truman")).toBe("harrystruman");
    expect(normalizePresidentialName("James Madison Jr.")).toBe("jamesmadisonjr");
    expect(normalizePresidentialName("Barack Hussein Obama II")).toBe("barackhusseinobamaii");
  });

  it("keeps 45 unique displayed names and search names", () => {
    const displayNames = PRESIDENTS.map((president) => president.displayName);
    const searchNames = PRESIDENTS.map((president) => president.searchName);
    expect(PRESIDENTS).toHaveLength(45);
    expect(new Set(displayNames).size).toBe(45);
    expect(new Set(searchNames).size).toBe(45);
    expect(displayNames).toContain("Stephen Grover Cleveland");
    expect(displayNames.filter((name) => name.includes("Cleveland"))).toHaveLength(1);
  });
});

describe("presidential guessing engine", () => {
  it("starts from the full roster and does not take a selected president", () => {
    const session = startSession(PRESIDENTS, QUESTION_LIMIT);
    const names = session.candidates.map((candidate) => candidate.displayName);
    expect(names).toEqual(PRESIDENTS.map((president) => president.displayName));
    expect(session.phase).toBe("asking");
    expect(session.questionsAsked).toBe(1);
  });

  it("identifies every president from truthful answers without repeating letters", () => {
    expect(Object.keys(truthfulPaths)).toHaveLength(PRESIDENTS.length);

    PRESIDENTS.forEach((president) => {
      const session = playTruthfully(president);
      expect(session.phase).toBe("guess");
      expect(session.candidates.map((candidate) => candidate.displayName)).toEqual([
        president.displayName,
      ]);
      expect(pathFor(startSession(PRESIDENTS, QUESTION_LIMIT), president)).toBe(
        truthfulPaths[president.displayName],
      );
      expect(describeSession(session).question).toBe(`Did you choose ${president.displayName}?`);
      expect(describeSession(session).remaining).toBe("");
    });
  });

  it("reports a guess when the question budget leaves more than one name", () => {
    const opened = startSession(PRESIDENTS, 0);
    expect(opened.phase).toBe("guess");
    expect(opened.candidates).toHaveLength(45);
    expect(describeSession(opened).progress).toBe("My guess");
    expect(describeSession(opened).question).toBe("Did you choose George Washington?");
    expect(describeSession(opened).remaining).toBe("Your answers left 45 possible presidents.");

    const asked = startSession(PRESIDENTS, 1);
    expect(asked.phase).toBe("asking");
    const afterOne = answerSession(asked, true);
    expect(afterOne.phase).toBe("guess");
    expect(afterOne.candidates.length).toBeGreaterThan(1);
    expect(describeSession(afterOne).remaining).toContain("possible presidents");
  });

  it("reports an inconsistent answer instead of inventing a name", () => {
    const session = continueSession({
      candidates: [PRESIDENTS[0]],
      availableLetters: ["q"],
      questionsAsked: 1,
      questionLimit: QUESTION_LIMIT,
      pendingAnswer: { letter: "q", answerIsYes: true },
    });
    expect(session.phase).toBe("inconsistent");
    expect(session.candidates).toHaveLength(0);
    expect(describeSession(session)).toEqual({
      progress: "No match",
      question: "Those answers do not match any name in the list.",
      remaining: "Check the full spelling and try again.",
    });
  });

  it("ignores answers once the session is no longer asking", () => {
    const finished = startSession(PRESIDENTS, 0);
    expect(answerSession(finished, true)).toBe(finished);
  });
});
