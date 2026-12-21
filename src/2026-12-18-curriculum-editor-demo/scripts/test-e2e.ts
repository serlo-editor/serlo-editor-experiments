import { connect } from "node:net"

async function runE2eTests() {
  const tests = [...new Bun.Glob("src/**/*.e2e.ts").scanSync(".")]
  if (tests.length === 0) throw new Error("No E2E tests found")

  let server: Bun.Subprocess | undefined
  try {
    if (!(await isPortTaken())) {
      server = Bun.spawn(["bun", "scripts/dev.ts"], {
        env: { ...process.env, PUBLIC_SYNC_HOST: "" },
        stdout: "ignore",
        stderr: "inherit",
      })
      await waitForDemo()
    }

    return await Bun.spawn(
      ["bun", "test", ...tests.map((test) => `./${test}`), "--only-failures"],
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

async function waitForDemo() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch("http://localhost:3000/")).ok) return
    } catch {
      // Wait for the demo server.
    }
    await Bun.sleep(100)
  }
  throw new Error("Demo server did not start")
}

process.exitCode = await runE2eTests()
