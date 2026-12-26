for (const step of ["fix:delete-unused", "fix:lint", "fix:format", "check:tsc", "test"]) {
  const result = Bun.spawnSync([process.execPath, "run", step], { stdout: "pipe", stderr: "pipe" })

  if (!result.success) {
    process.stderr.write(`fix: ${step} failed\n`)
    process.stdout.write(result.stdout)
    process.stderr.write(result.stderr)
    process.exit(result.exitCode || 1)
  }
}
