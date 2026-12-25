import { existsSync } from "node:fs"
import { connect } from "node:net"
import { homedir } from "node:os"
import { join } from "node:path"

async function runE2eTests() {
  const storyIds = Bun.argv.slice(2)
  if (storyIds.some((storyId) => !storyId.trim())) {
    throw new Error("Usage: bun run test:e2e [story-id ...]")
  }
  const tests = [...new Bun.Glob("src/**/*.stories.e2e.ts").scanSync(".")]
  if (tests.length === 0) throw new Error("No gallery E2E tests found")

  let server: Bun.Subprocess | undefined
  try {
    if (!(await isPortTaken())) {
      server = Bun.spawn(["bun", "run", "gallery"], { stdout: "ignore", stderr: "inherit" })
      await waitForGallery()
    }

    return await Bun.spawn(
      [
        "bun",
        "test",
        ...tests.map((test) => `./${test}`),
        "--only-failures",
        ...(storyIds.length > 0
          ? [
              "--test-name-pattern",
              `^\\[[^\\]]*(?:${storyIds.map(storyPattern).join("|")})[^\\]]*\\] `,
            ]
          : []),
      ],
      { env: browserEnv(), stdin: "inherit", stdout: "inherit", stderr: "inherit" },
    ).exited
  } finally {
    server?.kill()
  }
}

function storyPattern(id: string) {
  return Array.from(id, (character) =>
    /[a-z]/i.test(character)
      ? `[${character.toLowerCase()}${character.toUpperCase()}]`
      : RegExp.escape(character),
  ).join("")
}

function browserEnv() {
  if (process.env.BUN_CHROME_PATH) return process.env

  const headlessShell = join(
    homedir(),
    ".cache/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-linux64/chrome-headless-shell",
  )
  return existsSync(headlessShell)
    ? { ...process.env, BUN_CHROME_PATH: headlessShell }
    : process.env
}

async function isPortTaken() {
  return await new Promise<boolean>((resolve) => {
    const socket = connect(3000, "127.0.0.1")
    socket.once("connect", () => {
      socket.end()
      resolve(true)
    })
    socket.once("error", () => resolve(false))
  })
}

async function waitForGallery() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch("http://localhost:3000/")).ok) return
    } catch {
      // Wait for Bun's gallery server.
    }
    await Bun.sleep(100)
  }
  throw new Error("Gallery server did not start")
}

process.exitCode = await runE2eTests()
