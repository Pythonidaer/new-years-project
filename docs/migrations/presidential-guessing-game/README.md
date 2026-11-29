# Presidential Guessing Game migration

The portfolio now owns the playable game. This directory keeps the standalone repository’s license, credits, and Git history so that history is not stranded on GitHub.

## Source

- Repository: https://github.com/Pythonidaer/presidential-guessing-game
- Deployment that this migration replaces: https://pythonidaer.github.io/presidential-guessing-game/
- Source commit: `3dccbed751155e47080dc05ce60550c9ee3761ff`
- Commit date: 2026-11-04 01:01:41 -0500
- Subject: Build adaptive presidential guessing game
- Branches in the backup: `main`, `looping`
- Pull-request heads in the backup: `refs/pull/1/head`, `refs/pull/2/head`, `refs/pull/3/head`
- Tags: the source repository had none
- History bundle: `presidential-guessing-game.bundle` (26,430 bytes)
- Verified on 2026-11-28: `git bundle verify` reported a complete history, and a clone contained the same 9 commits as the source mirror

Deleting the GitHub repository removes the GitHub Pages site at the URL above. Do that only after https://floatingpla.net/resources/blog/presidential-guessing-game has been deployed and the game has been played there.

## What the portfolio runs

The active behavior comes from `game.js` at the source commit above. `index.html` shows the original controls: reference select, start, six letter questions, yes/no, guess confirmation, and play again. The portfolio reimplements those controls in React. It does not load the standalone page.

Runtime files in the portfolio:

- `src/components/blog-tools/presidential-guessing-game/presidents.ts`
- `src/components/blog-tools/presidential-guessing-game/engine.ts`
- `src/components/blog-tools/presidential-guessing-game/PresidentialGuessingGame.tsx`
- `src/components/blog-tools/presidential-guessing-game/PresidentialGuessingGame.module.css`
- `src/data/blog/presidential_guessing_game.json`
- `public/presidential-guessing-game.svg`
- Registered in `src/pages/blogContent.tsx` as `presidential-guessing-game`

Article path: `/resources/blog/presidential-guessing-game`

## Left out of the portfolio runtime

These files are in the history bundle and are not imported by the site:

- `behavior.js` — earlier game behavior
- `letterEnhancerPractice.js` — practice code
- `letterFIlterPractice.js` — practice code (the capital `I` in the filename is original)
- `styles.css` — page-wide stylesheet, header, logo, and social navigation
- `index.html` — standalone document that loaded `game.js`

## License and credits

The standalone project is MIT licensed. Copyright (c) 2021 Jonathan M. Hammond. The full text is `LICENSE` in this directory. The portfolio’s own `LICENSE` is separate and stays in force for the rest of the site.

The name list and the minimax letter search in the portfolio code are adapted from that project. The source README also pointed at these learning references:

- [edureka RegEx in JavaScript](https://www.youtube.com/watch?v=B5iF6XBpcsI)
- [MDN Array.prototype.filter()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter)
- [MDN String.prototype.split()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/split)
- [MDN String.prototype.substr()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/substr)
- [Capitalize the first letter of each word, answered by Jonas Wilms](https://stackoverflow.com/questions/49385157/how-do-i-capitalize-the-first-letter-of-each-word-in-an-array-of-strings-writin)
- [Filter non-repeated data with Set](https://www.codegrepper.com/code-examples/javascript/how+to+filter+non+repeated+data+in+array+javascript)
- [MDN Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set)
- [Split a string into characters](https://stackoverflow.com/questions/6484670/how-do-i-split-a-string-into-an-array-of-characters)
- [MDN Array.prototype.join()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/join)
- [W3Schools list style types](https://www.w3schools.com/css/css_list.asp)
- [W3Schools select](https://www.w3schools.com/tags/tag_select.asp)
- [MDN String.prototype.replace()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace)

The source README’s “Future Improvements” section described an older random-letter version. `game.js` at `3dccbed` already chooses letters with the minimax search. That older description was not carried into the article.

Contact address recorded in the source README: codefolio.work@gmail.com

## Checks

From the portfolio root:

```bash
npm test -- src/__tests__/presidentialGuessingEngine.test.ts src/__tests__/presidentialGuessingGame.test.tsx --run
npm test -- --run
npm run lint
npm run build
```

The game component is loaded with `React.lazy` from `src/pages/blogContent.tsx`. The production build should keep it in its own chunk, separate from the initial script.

## Restore the historical source

From the portfolio root:

```bash
git clone docs/migrations/presidential-guessing-game/presidential-guessing-game.bundle presidential-guessing-game
git -C presidential-guessing-game switch looping
git -C presidential-guessing-game switch main
```

`main` is the branch the clone checks out first. `git switch looping` creates the local `looping` branch from the bundle. Confirmed after creating the bundle: both branch tips match the source (`main` is `3dccbed751155e47080dc05ce60550c9ee3761ff`, `looping` is `22c825eae575d206b85245e81a6be1bce2d7e7d0`), and `git rev-list --all` lists the same 9 commits.

To inspect the bundle without cloning:

```bash
git bundle verify docs/migrations/presidential-guessing-game/presidential-guessing-game.bundle
```
