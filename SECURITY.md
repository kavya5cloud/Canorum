# Security policy

Only the newest version of Canorum gets fixes.

## Report a problem

Please don't describe a security problem in a public issue. Open the **Security** tab of this repository and choose **Report a vulnerability**. If that button isn't there, open an issue that says only that you'd like to report something privately.

Say which version you used (`python3 canorum.py version`), what you did and what happened.

## What Canorum protects

- `canorum.py` makes no network requests. It only reads and writes its own database, and opens your browser when you ask for the journal.
- On Mac and Linux, only your user account can read the database.
- The dream journal listens on this computer only. It needs a secret link that changes each time, refuses requests meant for other addresses, and shows everything as plain text.
- The website runs no scripts from other companies and sets no cookies. A strict Content Security Policy enforces the first part.

## What it can't protect

- Your agent acts with the permissions you gave it. Canorum only suggests ideas, so keep approvals on for anything risky.
- In a swarm, agents that share a project read each other's ideas. Only share a project between agents you trust.
- The database isn't encrypted. Don't put passwords or keys in goals, ideas or notes.
- Programs already running as you can read your files, including this one.

No outside expert has audited this code.
