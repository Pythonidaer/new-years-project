import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, ReactNode, RefObject } from "react";
import {
  CORRECT_RESULT,
  INCORRECT_RESULT,
  QUESTION_LIMIT,
  answerSession,
  describeSession,
  startSession,
  type GameSession,
} from "./engine";
import { PRESIDENTS, type President } from "./presidents";
import styles from "./PresidentialGuessingGame.module.css";

type ResultOutcome = "correct" | "incorrect";

export type PresidentialGuessingGameProps = {
  roster?: readonly President[];
  questionLimit?: number;
};

type GameState = {
  selection: string;
  session: GameSession | null;
  result: ResultOutcome | null;
  restoreFocus: boolean;
};

const INITIAL_STATE: GameState = {
  selection: "",
  session: null,
  result: null,
  restoreFocus: false,
};

type RoundHandlers = {
  onAnswer: (_answerIsYes: boolean) => void;
  onConfirm: (_wasCorrect: boolean) => void;
  onReplay: () => void;
};

function resultMessage(result: ResultOutcome): string {
  if (result === "correct") return CORRECT_RESULT;
  return INCORRECT_RESULT;
}

function focusNode(node: HTMLElement | null): void {
  if (!node) return;
  node.focus();
}

function CopyLine({ text, className }: { text: string; className: string }) {
  if (!text) return null;
  return <p className={className}>{text}</p>;
}

function RoundStatus({
  session,
  result,
}: {
  session: GameSession;
  result: ResultOutcome | null;
}) {
  const copy = describeSession(session);
  const outcome = result ? resultMessage(result) : "";
  return (
    <div className={styles.status} aria-live="polite" aria-atomic="true">
      <p className={styles.progress}>{copy.progress}</p>
      <h2 className={styles.question}>{copy.question}</h2>
      <CopyLine text={copy.remaining} className={styles.remaining} />
      <CopyLine text={outcome} className={styles.result} />
    </div>
  );
}

function RoundActions({
  session,
  result,
  yesRef,
  correctRef,
  againRef,
  onAnswer,
  onConfirm,
  onReplay,
}: RoundHandlers & {
  session: GameSession;
  result: ResultOutcome | null;
  yesRef: RefObject<HTMLButtonElement | null>;
  correctRef: RefObject<HTMLButtonElement | null>;
  againRef: RefObject<HTMLButtonElement | null>;
}) {
  if (session.phase === "asking") {
    return (
      <div className={styles.actions}>
        <button type="button" className={styles.control} ref={yesRef} onClick={() => onAnswer(true)}>
          Yes
        </button>
        <button
          type="button"
          className={`${styles.control} ${styles.secondary}`}
          onClick={() => onAnswer(false)}
        >
          No
        </button>
      </div>
    );
  }

  if (session.phase === "guess" && result === null) {
    return (
      <div className={styles.actions}>
        <button type="button" className={styles.control} ref={correctRef} onClick={() => onConfirm(true)}>
          You got it!
        </button>
        <button
          type="button"
          className={`${styles.control} ${styles.secondary}`}
          onClick={() => onConfirm(false)}
        >
          Not this time
        </button>
      </div>
    );
  }

  return (
    <div className={styles.actions}>
      <button type="button" className={styles.control} ref={againRef} onClick={onReplay}>
        Play again
      </button>
    </div>
  );
}

export function PresidentialRound({
  session,
  result,
  onAnswer,
  onConfirm,
  onReplay,
}: RoundHandlers & {
  session: GameSession;
  result: ResultOutcome | null;
}) {
  const yesRef = useRef<HTMLButtonElement>(null);
  const correctRef = useRef<HTMLButtonElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (session.phase === "asking") {
      focusNode(yesRef.current);
      return;
    }
    if (session.phase === "guess" && result === null) {
      focusNode(correctRef.current);
      return;
    }
    focusNode(againRef.current);
  }, [session, result]);

  return (
    <>
      <RoundStatus session={session} result={result} />
      <RoundActions
        session={session}
        result={result}
        yesRef={yesRef}
        correctRef={correctRef}
        againRef={againRef}
        onAnswer={onAnswer}
        onConfirm={onConfirm}
        onReplay={onReplay}
      />
    </>
  );
}

function SetupRound({
  roster,
  selection,
  restoreFocus,
  onSelect,
  onStart,
}: {
  roster: readonly President[];
  selection: string;
  restoreFocus: boolean;
  onSelect: (_value: string) => void;
  onStart: () => void;
}) {
  const selectId = useId();
  const hintId = useId();
  const selectRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!restoreFocus) return;
    focusNode(selectRef.current);
  }, [restoreFocus]);

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    onSelect(event.target.value);
  }

  return (
    <>
      <p className={styles.lead}>
        Choose the full name you want to be asked about, including any middle name or suffix.
        The list is a spelling reference. Starting a game does not tell the questions which name you picked.
      </p>
      <label className={styles.label} htmlFor={selectId}>
        Full presidential names
      </label>
      <select
        ref={selectRef}
        id={selectId}
        className={styles.names}
        value={selection}
        onChange={handleChange}
      >
        <option value="">Choose a name to confirm your choice…</option>
        {roster.map((president) => (
          <option key={president.id} value={president.displayName}>
            {president.displayName}
          </option>
        ))}
      </select>
      <p id={hintId} className={styles.hint}>
        Choose a name to enable Start game.
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.control}
          disabled={selection === ""}
          aria-describedby={hintId}
          onClick={onStart}
        >
          Start game
        </button>
      </div>
    </>
  );
}

function GameFrame({ children }: { children: ReactNode }) {
  return (
    <section className={styles.game} data-blog-tool-root aria-label="Presidential guessing game">
      {children}
    </section>
  );
}

export function PresidentialGuessingGame({
  roster = PRESIDENTS,
  questionLimit = QUESTION_LIMIT,
}: PresidentialGuessingGameProps) {
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const names = roster;
  const limit = questionLimit;

  function handleSelect(value: string) {
    setState((current) => ({
      ...current,
      selection: value,
      restoreFocus: false,
    }));
  }

  function handleStart() {
    if (state.selection === "") return;
    const session = startSession(names, limit);
    setState({
      selection: state.selection,
      session,
      result: null,
      restoreFocus: false,
    });
  }

  function handleAnswer(answerIsYes: boolean) {
    if (!state.session || state.session.phase !== "asking") return;
    setState({
      ...state,
      session: answerSession(state.session, answerIsYes),
      result: null,
    });
  }

  function handleConfirm(wasCorrect: boolean) {
    if (!state.session || state.session.phase !== "guess") return;
    setState({
      ...state,
      result: wasCorrect ? "correct" : "incorrect",
    });
  }

  function handleReplay() {
    setState({
      selection: "",
      session: null,
      result: null,
      restoreFocus: true,
    });
  }

  if (!state.session) {
    return (
      <GameFrame>
        <SetupRound
          roster={names}
          selection={state.selection}
          restoreFocus={state.restoreFocus}
          onSelect={handleSelect}
          onStart={handleStart}
        />
      </GameFrame>
    );
  }

  return (
    <GameFrame>
      <PresidentialRound
        session={state.session}
        result={state.result}
        onAnswer={handleAnswer}
        onConfirm={handleConfirm}
        onReplay={handleReplay}
      />
    </GameFrame>
  );
}
