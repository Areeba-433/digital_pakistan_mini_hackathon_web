"""Close or open the PRs in the event repo. Run it from your own computer.

    python3 scripts/prs.py list              show all PRs
    python3 scripts/prs.py close all         close every open PR
    python3 scripts/prs.py close 3 7         close only PR 3 and PR 7
    python3 scripts/prs.py open all          open every closed PR again
    python3 scripts/prs.py open 3 7          open only PR 3 and PR 7 again

Options:
    --repo OWNER/REPO     which repo (not needed if you run it inside your copy of the repo)
    --message "text"      comment to leave on each PR
    --yes                 don't ask before making changes

Before closing, it saves the last commit of each PR in a file named saved-prs-....csv.
It never merges or deletes anything. Merged PRs are skipped.
You need Python 3 and the GitHub CLI, signed in with `gh auth login`.
On Windows, type `python` or `py` in place of `python3`.
"""
import argparse
import csv
import json
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone

PKT = timezone(timedelta(hours=5))
FIELDS = ["number", "title", "state", "createdAt", "headRefOid", "url"]
LIMIT = 1000
CLOSED = ("Submissions are closed. We saved the last version of your project, and judges will mark that version: "
          "commit `{}`. A closed PR is normal. It does not mean you are rejected. Thank you!")


def gh(*args):
    try:
        return subprocess.run(["gh", *args], check=True, capture_output=True, text=True, encoding="utf-8").stdout
    except FileNotFoundError:
        sys.exit("GitHub CLI is not installed, or this window can't find it. See https://cli.github.com")


def get_prs(repo):
    try:
        prs = json.loads(gh("pr", "list", "--repo", repo, "--state", "all", "--limit", str(LIMIT), "--json", ",".join(FIELDS)))
    except subprocess.CalledProcessError as e:
        sys.exit(f"Could not read the PRs. Nothing was changed.\n{e.stderr.strip()}")
    if len(prs) >= LIMIT:
        sys.exit("Too many PRs to read safely. Nothing was changed.")
    return {p["number"]: p for p in sorted(prs, key=lambda p: p["number"])}


def pick(prs, which, want, verbose=True):
    """Returns the PRs to change. `want` is the state they must have now."""
    if which == ["all"]:
        return [p for p in prs.values() if p["state"] == want]
    chosen = []
    for n in dict.fromkeys(int(x) for x in which):
        if n not in prs:
            problem = "not found"
        elif prs[n]["state"] != want:
            problem = f"already {prs[n]['state'].lower()}"
        else:
            chosen.append(prs[n])
            continue
        if verbose:
            print(f"Skipping PR {n}: {problem}")
    return chosen


def show(prs):
    for p in prs:
        print(f"  {p['number']:>4}  {p['state'].lower():<7} {p['headRefOid'][:7]}  {p['title']}")


def save(prs):
    now = datetime.now(PKT)
    name = f"saved-prs-{now:%Y%m%d-%H%M%S-%f}.csv"
    with open(name, "x", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(FIELDS)
        w.writerows([p[k] for k in FIELDS] for p in prs)
    print(f"Saved {len(prs)} PRs at {now:%I:%M:%S %p} in {name}")


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("action", choices=["list", "close", "open"])
    a.add_argument("which", nargs="*", metavar="all | PR numbers")
    a.add_argument("--repo")
    a.add_argument("--message")
    a.add_argument("--yes", action="store_true")
    a = a.parse_args()
    which = [w.lstrip("#").lower() for w in a.which]
    if a.action == "list" and which:
        sys.exit("`list` shows every PR. Use it without numbers.")
    if a.action != "list" and which != ["all"] and not (which and all(w.isascii() and w.isdigit() for w in which)):
        sys.exit(f"Write `{a.action} all`, or give PR numbers, like `{a.action} 3 7`. Nothing was changed.")

    repo = a.repo
    if not repo:
        try:
            repo = gh("repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner").strip()
        except subprocess.CalledProcessError:
            sys.exit("I don't know which repo to use. Add --repo OWNER/REPO")
    prs = get_prs(repo)
    print(f"Repo: {repo}")

    if a.action == "list":
        show(prs.values())
        print(f"{sum(p['state'] == 'OPEN' for p in prs.values())} open, {len(prs)} in total")
        return 0

    closing = a.action == "close"
    want = "OPEN" if closing else "CLOSED"
    todo = pick(prs, which, want)
    if not todo:
        print("Nothing to do.")
        return 0
    print(f"\nPRs to {a.action}:")
    show(todo)
    if not a.yes:
        if input(f"\n{a.action.capitalize()} these {len(todo)} PRs in {repo}? Type yes: ").strip().lower() != "yes":
            print("Stopped. Nothing was changed.")
            return 0

    if closing:
        # Read again, so we save the newest commits at the moment you typed yes
        todo = pick(get_prs(repo), which, want, verbose=False)
        save(todo)
    message = a.message or (CLOSED if closing and which == ["all"] else None)
    failed = []
    for p in todo:
        n = str(p["number"])
        args = ["pr", "close" if closing else "reopen", n, "--repo", repo]
        if message:
            args += ["--comment", message.replace("{}", p["headRefOid"])]
        try:
            gh(*args)
            print(f"{'Closed' if closing else 'Opened'} PR {n}: {p['title']}")
        except subprocess.CalledProcessError as e:
            print(f"Could not {a.action} PR {n}: {e.stderr.strip()}")
            failed.append(n)
        time.sleep(1)

    if closing and which == ["all"]:
        done = {p["number"] for p in todo}
        new = [str(p["number"]) for p in get_prs(repo).values() if p["state"] == "OPEN" and p["number"] not in done]
        if new:
            print("\nNew PRs came in while closing. They were not saved. To close them: close " + " ".join(new))
    if failed:
        print(f"\nTry these again: {a.action} " + " ".join(failed))
        return 1
    print("Done.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
