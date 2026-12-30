# 🎄 Git & GitHub — The Christmas Workshop

Welcome to the workshop. This is the quick Git guide for keeping Everglow Village (and your other projects) safe, tidy, and up to date.

## 🎁 First-time setup for a project

Create an empty repository on GitHub, then open PowerShell in the project folder:

```powershell
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

Replace `USERNAME` and `REPOSITORY` with your actual GitHub details.

## ❄️ Everyday save & upload

After editing files:

```powershell
git status
git add .
git commit -m "Describe what changed"
git push
```

Example commit messages:

```powershell
git add .
git commit -m "Add winter decorations"
git push
```

## 🛷 Get the latest version

If the GitHub repository has changes you do not have locally:

```powershell
git pull
```

If you want to download a project for the first time:

```powershell
git clone https://github.com/USERNAME/REPOSITORY.git
```

## 🔎 Useful workshop commands

| Command | What it does |
|---|---|
| `git status` | Shows changed and untracked files |
| `git log --oneline -5` | Shows the latest five commits |
| `git remote -v` | Shows connected GitHub remotes |
| `git branch` | Shows local branches |
| `git diff` | Shows unstaged changes |
| `git diff --staged` | Shows staged changes |

## 🌲 Create a feature branch

```powershell
git switch -c feature-name
```

When the feature is ready:

```powershell
git switch main
git merge feature-name
git push
```

## 🧤 Undo carefully

Unstage files without deleting your edits:

```powershell
git restore --staged .
```

Discard edits to tracked files (⚠️ this permanently removes those uncommitted edits):

```powershell
git restore .
```

Do not use `git reset --hard` or `git push --force` unless you understand exactly what they will overwrite.

## 🔐 Keep secrets out of Git

- Never commit passwords, private host links, API secrets, Supabase service-role keys, or `.env` files.
- Use `.gitignore` for generated files, local settings, and dependencies.
- A Supabase publishable/anon key is designed for browser use, but database security must still be enforced with correct policies and RPC permissions.
- Check `git status` before committing.

## 🧭 If a push is rejected

First try:

```powershell
git pull --rebase
git push
```

If Git reports a merge conflict, stop and resolve the conflict before pushing. Do not force-push as a shortcut.

---

**A commit is a save point. A push sends it to GitHub. A pull brings remote changes home.**

Happy coding, and may your branches stay merry and your merges stay conflict-free! 🎅
