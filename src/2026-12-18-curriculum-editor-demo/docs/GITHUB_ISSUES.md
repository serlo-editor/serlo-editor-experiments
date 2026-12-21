# GitHub issues

Always write issue titles, bodies, and comments in English, regardless of the conversation language.

Run `gh` from the repository root. For a different repository, pass `--repo OWNER/REPO` or, when viewing an issue, use its full URL.

- **List:** `gh issue list` shows open issues. Add `--state all` to include closed issues or `--search 'search terms'` to filter.
- **Create:** `gh issue create --title 'Issue title' --body-file issue.md` publishes without prompting and prints the URL. For inline text, use `--body 'Issue body'` instead of `--body-file`.
- **Retrieve:** `gh issue view 123` accepts an issue number or URL. Add `--comments` to include the discussion.

See `gh issue --help`; add `--help` to a subcommand for its options.
