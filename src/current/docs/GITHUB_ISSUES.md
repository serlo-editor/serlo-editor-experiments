# GitHub issues

Use the GitHub CLI (`gh`) to list, create, and retrieve issues. Always write issue titles, bodies, and comments in English, regardless of the conversation language.

Run these commands from the repository root. Add `--repo OWNER/REPO` to target a different repository explicitly.

- **List:** `gh issue list` shows open issues by default. Use `--state all` to include closed issues or `--search 'editor toolbar'` to narrow results.
- **Create:** `gh issue create --title 'Document keyboard shortcuts' --body 'List the shortcuts supported by the editor.'` posts the issue without prompting and prints its URL. For a longer Markdown body, use `--body-file path/to/issue.md` instead of `--body`.
- **Retrieve:** `gh issue view 123` shows issue details. Use the issue URL instead of its number when available, and add `--comments` to include the discussion.

For more options, run `gh issue --help` or `gh issue <command> --help`.
