# AI worksheet demo

From the repository root:

```sh
bun run --cwd src/2026-12-15-content-creation-with-ai dev
```

Open <http://127.0.0.1:3000>. The server only listens on loopback. `pi` must be on your path and signed in to a working provider. To select a different Pi model, set `WORKSHEET_AI_MODEL=provider/model` when starting the server. No browser API key is needed. The worksheet and prompts are sent to Pi’s configured provider; use demo content only.

## Rehearsal

1. Click **Beispiel: Arbeitsblatt zu Brüchen**, then **Senden**.
2. Ask **„Mach die Einführung einfacher für jüngere Kinder.“** in the main chat.
3. Click **Mit KI ändern** on the second exercise and ask **„Verwende einen Schokoriegel statt eines Apfels.“**
4. Open **Element hinzufügen** above that exercise, select **Mit KI hinzufügen**, and ask for a worked example.

Use your OS dictation in the chat field if you want to speak a prompt. Chat edits are applied directly; a whole-worksheet prompt replaces the item list. Generated items support plain paragraphs, single-choice questions, multiple-choice questions, and fill-in-the-blank exercises. Use the editor to add richer formatting or other exercise types manually. Reloading starts an empty worksheet.

If Pi or the network is unavailable, stop the server and run:

```sh
bun run --cwd src/2026-12-15-content-creation-with-ai dev --fixture
```

This mode uses fixed fractions examples regardless of prompt wording and exercises the same editor updates without calling Pi.
