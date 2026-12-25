import { connect } from "node:net"

async function runE2eTests() {
  const args = Bun.argv.slice(2)
  if (args.length > 1 || (args.length === 1 && !args[0]?.trim())) {
    throw new Error("Usage: bun run test:e2e [story-id]")
  }
  const [storyId] = args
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
        ...(storyId ? ["--test-name-pattern", `^${RegExp.escape(`[${storyId}] `)}`] : []),
      ],
      { stdin: "inherit", stdout: "inherit", stderr: "inherit" },
    ).exited
  } finally {
    server?.kill()
  }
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
