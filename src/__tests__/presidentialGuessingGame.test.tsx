import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/context/ThemeContext";
import { useTheme } from "@/context/useTheme";
import { BlogPost } from "@/pages/BlogPost";
import * as blogData from "@/data/blog";
import type { BlogPost as BlogPostType } from "@/data/blog";
import {
  CORRECT_RESULT,
  INCORRECT_RESULT,
  continueSession,
} from "@/components/blog-tools/presidential-guessing-game/engine";
import { PRESIDENTS } from "@/components/blog-tools/presidential-guessing-game/presidents";
import {
  PresidentialGuessingGame,
  PresidentialRound,
} from "@/components/blog-tools/presidential-guessing-game/PresidentialGuessingGame";

function renderGame(questionLimit?: number) {
  return render(
    <ThemeProvider>
      <PresidentialGuessingGame questionLimit={questionLimit} />
    </ThemeProvider>,
  );
}

function chooseName(name: string) {
  fireEvent.change(screen.getByLabelText("Full presidential names"), {
    target: { value: name },
  });
}

function answer(label: "Yes" | "No") {
  fireEvent.click(screen.getByRole("button", { name: label }));
}

function ThemeSwap() {
  const { loadPreset } = useTheme();
  return (
    <>
      <button type="button" onClick={() => loadPreset("noir")}>Use noir</button>
      <PresidentialGuessingGame />
    </>
  );
}

describe("PresidentialGuessingGame", () => {
  it("keeps Start game disabled until a reference name is chosen", () => {
    renderGame();
    const start = screen.getByRole("button", { name: "Start game" });
    expect(start).toBeDisabled();
    expect(screen.getAllByRole("option")).toHaveLength(PRESIDENTS.length + 1);
    expect(screen.getByRole("option", { name: "James Madison Jr." })).toBeInTheDocument();

    chooseName("Rutherford Birchard Hayes");
    expect(start).toBeEnabled();
  });

  it("plays a game, confirms the guess, and clears the session on replay", () => {
    renderGame();
    chooseName("Rutherford Birchard Hayes");
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));

    expect(screen.getByText("Question 1 of 6")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /letter “C”/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes" })).toHaveFocus();
    answer("Yes");

    expect(screen.getByText("Question 2 of 6")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /letter “B”/ })).toBeInTheDocument();
    answer("Yes");

    expect(screen.getByRole("heading", { name: /letter “D”/ })).toBeInTheDocument();
    answer("Yes");

    expect(screen.getByRole("heading", { name: "Did you choose Rutherford Birchard Hayes?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "You got it!" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "You got it!" }));
    expect(screen.getByText(CORRECT_RESULT)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "You got it!" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    const start = screen.getByRole("button", { name: "Start game" });
    expect(start).toBeDisabled();
    expect(screen.getByLabelText("Full presidential names")).toHaveValue("");
    expect(screen.getByLabelText("Full presidential names")).toHaveFocus();
    expect(screen.queryByText(/Question/)).not.toBeInTheDocument();
  });

  it("records an incorrect guess without keeping the previous round", () => {
    renderGame();
    chooseName("Abraham Lincoln");
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    answer("Yes");
    answer("Yes");
    answer("No");
    answer("No");
    fireEvent.click(screen.getByRole("button", { name: "Not this time" }));
    expect(screen.getByText(INCORRECT_RESULT)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expect(screen.queryByText(INCORRECT_RESULT)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start game" })).toBeDisabled();
  });

  it("shows an ambiguous result as a guess and keeps the remaining count", () => {
    renderGame(1);
    chooseName("George Washington");
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    answer("No");
    expect(screen.getByText("My guess")).toBeInTheDocument();
    expect(screen.getByText(/Your answers left \d+ possible presidents/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "You got it!" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not this time" })).toBeInTheDocument();
  });

  it("shows the no-match state and can play again", () => {
    const session = continueSession({
      candidates: [PRESIDENTS[0]],
      availableLetters: ["q"],
      questionsAsked: 1,
      questionLimit: 6,
      pendingAnswer: { letter: "q", answerIsYes: true },
    });
    const onReplay = vi.fn();
    render(
      <PresidentialRound
        session={session}
        result={null}
        onAnswer={vi.fn()}
        onConfirm={vi.fn()}
        onReplay={onReplay}
      />,
    );
    expect(screen.getByRole("heading", { name: "Those answers do not match any name in the list." })).toBeInTheDocument();
    expect(screen.getByText("Check the full spelling and try again.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Yes" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expect(onReplay).toHaveBeenCalledOnce();
  });

  it("keeps an active game when the theme changes", () => {
    render(
      <ThemeProvider>
        <ThemeSwap />
      </ThemeProvider>,
    );
    chooseName("Rutherford Birchard Hayes");
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    answer("Yes");
    expect(screen.getByText("Question 2 of 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Use noir" }));
    expect(screen.getByText("Question 2 of 6")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /letter “B”/ })).toBeInTheDocument();
  });
});

describe("presidential guessing blog placeholder", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("renders the game from the article placeholder", async () => {
    const slug = "presidential-guessing-game";
    const mockPost: BlogPostType = {
      id: 24,
      title: "Building a Presidential Guessing Game with JavaScript",
      date: "November 28, 2026",
      excerpt: "A letter-by-letter guessing game.",
      category: "JavaScript & TypeScript",
      image: "/presidential-guessing-game.svg",
      link: `/resources/blog/${slug}`,
      slug,
      author: "Johnny Hammond",
      content: [
        "<p>Before the game.</p>",
        '<div data-blog-tool="presidential-guessing-game"></div>',
        '<div data-blog-tool="contrast-comparison"></div>',
        '<div class="youtube-embed" data-video-id="fLtCRU6Vzz4" data-title="Still embedded"></div>',
      ].join(""),
      tags: ["JavaScript"],
    };

    vi.spyOn(blogData, "loadAllBlogPosts").mockResolvedValue(undefined);
    vi.spyOn(blogData, "getBlogPostBySlug").mockReturnValue(mockPost);
    vi.spyOn(blogData, "getRelatedPosts").mockReturnValue([]);

    render(
      <MemoryRouter initialEntries={[`/resources/blog/${slug}`]}>
        <ThemeProvider>
          <Routes>
            <Route path="/resources/blog/:slug" element={<BlogPost />} />
          </Routes>
        </ThemeProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole("region", { name: "Presidential guessing game" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start game" })).toBeDisabled();
    expect(await screen.findByRole("region", { name: "Contrast comparison" })).toBeInTheDocument();
    const iframe = document.querySelector('iframe[src*="youtube.com/embed/fLtCRU6Vzz4"]');
    expect(iframe).toBeInTheDocument();
    expect(document.querySelectorAll("[data-blog-tool-root]").length).toBeGreaterThanOrEqual(2);
  });
});
