# Canorum

**It makes your agent dream.** See it at [canorum.vercel.app](https://canorum.vercel.app).

![The Canorum home page](docs/preview.png)

Canorum is an MCP server for AI agents. Your agent hands over its ideas, and Canorum picks which one to try next. When nothing works, it puts the agent to sleep: it scrambles what the agent tried into a strange place with one impossible law, and the agent dreams there. The agent wakes up with new ideas and tests them for real.

It's one Python file with no dependencies, no account and no network requests.

## Set it up

You need Python 3.8 or later. Save `canorum.py` in your home folder, then connect your app:

| App | Command |
|---|---|
| Claude Code | `claude mcp add canorum -- python3 ~/canorum.py` |
| Codex | `codex mcp add canorum -- python3 ~/canorum.py` |
| Gemini CLI | `gemini mcp add canorum python3 ~/canorum.py` |
| Cursor, Claude Desktop, others | `python3 ~/canorum.py setup`, then paste what it prints into the app's MCP settings |

Then tell your agent:

> Use Canorum to work on this. Give it at least five ideas, including two you'd normally reject.

To make it dream straight away, say "Sleep on this with Canorum." To read its dreams in your browser, run `python3 ~/canorum.py ui`. To delete everything it saved, run `python3 ~/canorum.py forget`.

## The tools

| Tool | What it does |
|---|---|
| `start` | Takes a goal and some ideas, each rated from 0 to 10 |
| `next` | Gives the one idea to try now, or says to sleep after four results without progress |
| `dream` | Gives a strange place, one impossible law and pieces of what was tried |
| `wake` | Takes the dream and the new ideas it left behind, which are tested first |
| `report` | Records a dead end, progress or a solution |
| `journal` | Reads back everything that was tried, and every dream |

Give several agents the same project name and every eighth one becomes the dreamer.

## What we know, and what we don't

- In our largest trap, the way Canorum picks ideas escaped in 146 of 200 runs within 10,000 steps. Always taking the best-looking idea escaped in 0 of 20.
- It has a price. On ordinary puzzles the same rule took 16% to 24% more steps.
- Those tests used small search programs, not language models.
- **We haven't tested whether dreams help a real AI agent.**
- Canorum passes its tests with the official MCP Python client. It hasn't been tried inside each app listed above yet.

## Security and privacy

Canorum works on your computer and makes no network requests. Read [SECURITY.md](SECURITY.md) for what it protects, what it can't, and how to report a problem.

## What's here

- `canorum.py` and `test_canorum.py`: the product and its tests (`python3 test_canorum.py`)
- `site/`: the website. Run `python3 -m http.server -d site` to see it. `vercel.json` publishes this folder on Vercel. Outside Claude, the dream box gives visitors a prompt to paste into their own AI.
- `papers/`: two working drafts, not peer reviewed, with their code
- `font/`: the script that draws Canorum Pixel, the site's lettering

`site/canorum.txt` is a copy of `canorum.py` for the download button. Update both together.

## Credits

The site uses [Geist](https://github.com/vercel/geist-font) and Newsreader, under the SIL Open Font License. Other names and logos belong to their owners, who don't endorse Canorum.
