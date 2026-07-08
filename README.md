# Jira Copy Ticket as Link

A tiny, local Chrome (Manifest V3) extension. On any Jira Cloud site, press
**Command+C** (macOS) / **Ctrl+C** (Windows/Linux) — with **nothing selected** —
to copy the current ticket as a rich hyperlink to your clipboard.

- Link text: `KEY Ticket Title` (e.g. `ABC-10097 Fix login bug`)
- Link target: the canonical non-modal URL, e.g. `https://<company>.atlassian.net/browse/ABC-10097`
- Plain-text fallback: `KEY Ticket Title (URL)`

It works on **every** Jira Cloud instance (`*.atlassian.net`), so it's fine if you
work across multiple companies — no per-company configuration.

## When it triggers

- On a ticket page: `https://<company>.atlassian.net/browse/ABC-10097`
- On a board/backlog with the ticket open in a modal:
  `https://<company>.atlassian.net/jira/software/c/projects/ABC/boards/1340?selectedIssue=ABC-10097`

If you have text selected, Command+C behaves normally (regular copy). If no ticket
can be identified from the page, Command+C also behaves normally.

A brief toast (`Copied ABC-10097`) confirms the copy; an error toast shows if it fails.

## Install (load unpacked)

1. Open `chrome://extensions` in Chrome.
2. Toggle **Developer mode** on (top-right).
3. Click **Load unpacked** and select this `jira-copy-link` folder.
4. Open a Jira ticket and press Command/Ctrl+C.

To pick up code changes, click the **reload** icon on the extension card, then
refresh the Jira tab.

## Files

- `manifest.json` — MV3 config; injects the content script on `*.atlassian.net`.
- `content.js` — key/title extraction, keydown handling, clipboard write, toast.
- `toast.css` — toast styling.
- `icons/` — placeholder icons.

## Notes / limitations

- Jira Cloud is a single-page app; the title is read from the DOM with several
  selector fallbacks plus `document.title`. If Atlassian changes their markup, the
  selectors in `content.js` (`titleFromDom`) may need updating.
- Scope is Jira Cloud (`*.atlassian.net`). Self-hosted Jira Data Center on custom
  domains is not covered by default — add the host to `manifest.json` `matches` if needed.
- No network calls or Jira API usage — fully local, no auth required.
