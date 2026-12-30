<p align="center">
  <img src="docs/images/banner.webp" alt="Quorum, a board of AI advisors. Twelve named advisors sit around a table; one disagrees, and that stays on the record." width="100%">
</p>

Quorum puts your hardest decision in front of a panel of AI advisors. They argue it out in rounds, and you get one verdict with a confidence score and the strongest objection to it.

<p align="center">
  <img src="docs/images/board.webp" alt="Setting up a session: the question &quot;Raise funding or bootstrap?&quot; is filled in and the Boardroom mode is chosen." width="100%">
</p>

## How a session runs

```mermaid
flowchart LR
    A[Frame<br/>your question] --> B[Assemble<br/>pick a mode and a board]
    B --> C[Round 1<br/>each advisor answers alone]
    C --> D[Round 2<br/>they cross-examine]
    D --> E[Round 3<br/>final positions]
    E --> F[Verdict<br/>recommendation and minority report]
```

- **Nobody copies in round one.** Every advisor answers before seeing anyone else's view.
- **Changing your mind takes evidence.** In round two an advisor has to say what new evidence moved them, and a check flags answers that simply give in.
- **Reasoning counts, not votes.** The verdict is built from the steps each advisor used, so one well-supported argument can outweigh several weak ones.
- **Dissent survives.** Where someone still disagrees, their case is printed as a minority report.

## The board

| Thinks in | Advisors |
|---|---|
| Systems | The Strategist, The Growth Hacker, The Futurist, The Visionary |
| First principles | The Operator, The Ethicist, The Product Manager |
| Probabilities | The CFO, The Analyst |
| Attacks | The Skeptic, The Lawyer, The Devil's Advocate |

## Five modes

| Mode | Good for |
|---|---|
| **Boardroom** | Strategic choices with several valid paths |
| **Arena** | Either-or calls that need the best case on both sides |
| **Shark Tank** | A plan or pitch you want torn apart |
| **War Room** | Decisions due in hours, in two quick rounds |
| **Idea Lab** | Finding options before you judge them |

## Run it

You need [Bun](https://bun.sh) and a [Groq](https://console.groq.com) API key.

```bash
git clone https://github.com/francisreubenr-rvu/quorum.git
cd quorum
bun install
echo "GROQ_API_KEY=your_key_here" > .env.local
bun dev
```

Open `http://localhost:3000`. A session sends your question to Groq, so leave out anything you wouldn't want to share with it.

## Files

```text
src/app/              landing page, the boardroom at /app, and the API
src/lib/debate/       the rounds and the check for giving in too easily
src/lib/consensus/    turns the arguments into a verdict
src/lib/synths/       the twelve advisors
src/lib/llm/          calls to Groq, with retries, limits and fallbacks
docs/planning/        the original plan and its review
DESIGN.md, PRODUCT.md the look and the thinking behind it
```

## Where it stands

This is a first version. Sessions aren't saved to a database, arguments are matched by shared words instead of meaning, and all twelve advisors run on models served by Groq.

Quorum is an independent take on the idea behind [SynthBoard](https://www.synthboard.ai). Its advice comes from language models, so check anything that matters.
