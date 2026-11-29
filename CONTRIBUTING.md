# How we work on this project

**Team:** Abhay (project owner, client contact) and Arjun.
**Source of truth / live site:** `abhay04-09/sofa-and-services` → deployed on Vercel from `main`.
Nothing reaches `main` without passing the automated checks, and Arjun's work also needs Abhay's approval.

## Arjun

1. Work and push in `arjunchotrani/sofa-and-services` as usual.
2. Within ~30 minutes a pull request **"Updates from Arjun"** opens in Abhay's repo with your
   commits, changed files and CI results. (Abhay can also trigger it from *Actions*.)
3. If CI fails, fix it in your repo and push — the PR updates itself.
4. Once Abhay merges, the change is live. Pull Abhay's `main` before starting new work.

Before pushing, run `npm run check` (type-check, lint, tests). Never commit `.env`,
passwords, API keys or customer data.

## Abhay

- **Review Arjun's work:** open the "Updates from Arjun" PR → read *Files changed* →
  check CI is green → try the Vercel preview link on your phone → **Merge**.
- **See what Arjun has pushed (before the PR appears):** `npm run arjun:changes`
- **Your own changes:** commit on `main`, then `git push` (goes to both repos).
  CI runs on every push and emails you if anything fails.
- **Start of the day:** `npm run sync` (gets the latest approved `main` from your repo and
  mirrors it to Arjun's).

## Automated audit (runs without anyone remembering)

| What | When | Where to see it |
| --- | --- | --- |
| Type-check, lint, 30+ tests, production build | every push & PR | PR checks / *Actions* tab |
| `npm audit` — fails on high/critical vulnerabilities in production packages | every push & PR + every Monday | *Actions* tab, email on failure |
| Secret scan (gitleaks) — blocks leaked keys/passwords | every push & PR | PR checks |
| Dependabot — security & update PRs | weekly | *Pull requests* tab |
| Review required from `@abhay04-09` (CODEOWNERS) | every PR | PR page |

## One-time GitHub settings (Abhay's repo)

These must be clicked in GitHub; they can't be set from code.

1. **Settings → Branches → Add branch ruleset** (or *Add rule*) for `main`:
   - ✅ Require a pull request before merging → ✅ Require review from Code Owners
   - ✅ Require status checks to pass → add **checks** and **secret-scan**
   - ✅ Block force pushes
   - Bypass list: add yourself (repository admin) so you can still push your own fixes directly.
2. **Settings → Code security** → enable **Dependabot alerts**, **Dependabot security updates**,
   **Secret scanning** and **Push protection** (if shown for your plan).
3. **Settings → Actions → General** → Workflow permissions: **Read and write**, and tick
   **Allow GitHub Actions to create and approve pull requests** (needed for the Arjun sync PR).
4. **Watch → All activity** on the repo so every PR, check failure and Dependabot alert emails you.
5. **Vercel → Settings → Git:** production branch `main`; previews on for pull requests.
