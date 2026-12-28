import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const SCRIPT = resolve(__dirname, "..", "..", "docker", "start.sh");
const EXECUTABLE = 0o755;
const POLL_MS = 50;

const PNPM = "#!/bin/sh\n";

const AJS = `#!/usr/bin/env node
const fs = require("node:fs");
const name = process.argv[2] === "project" ? "backend" : "dashboard";
process.on("SIGTERM", () =>
  setTimeout(() => {
    fs.writeFileSync(name + ".stopped", "");
    process.exit(0);
  }, 500),
);
if (name === "backend") {
  const server = require("node:http").createServer((_, response) => response.end());
  server.listen(0, "127.0.0.1", () => {
    const endpoints = [{ port: server.address().port }];
    fs.writeFileSync(".antelope/dev.json", JSON.stringify({ servers: { api: { endpoints } } }));
  });
}
fs.writeFileSync(name + ".started", "");
setInterval(() => {
  if (fs.existsSync(name + ".crash")) process.exit(7);
}, 50);
`;

type Service = "backend" | "dashboard";

/** `docker/start.sh` running in a scratch project whose `ajs` is a stub that takes 500 ms to stop. */
export class StartScript {
  readonly #folder = mkdtempSync(join(tmpdir(), "start-script-"));
  readonly #process: ChildProcess;
  readonly #exit: Promise<unknown[]>;

  constructor() {
    const bin = join(this.#folder, "node_modules", ".bin");
    mkdirSync(bin, { recursive: true });
    mkdirSync(join(this.#folder, ".antelope"));
    copyFileSync(SCRIPT, join(this.#folder, "start.sh"));
    writeFileSync(join(bin, "pnpm"), PNPM, { mode: EXECUTABLE });
    writeFileSync(join(bin, "ajs"), AJS, { mode: EXECUTABLE });
    this.#process = spawn("sh", ["start.sh"], {
      cwd: this.#folder,
      detached: true,
      env: {
        ...process.env,
        PATH: `${bin}${delimiter}${process.env.PATH ?? ""}`,
      },
      stdio: "ignore",
    });
    this.#exit = once(this.#process, "exit");
  }

  /** Resolves once both the backend and the dashboard run, and rejects when the script ends first. */
  async started(): Promise<void> {
    while (!this.#has("dashboard.started")) {
      if (this.#process.exitCode !== null || this.#process.signalCode !== null)
        throw new Error("start.sh ended before the dashboard started");
      await sleep(POLL_MS);
    }
  }

  /** Makes a running service exit with an error. */
  crash(service: Service): void {
    writeFileSync(join(this.#folder, `${service}.crash`), "");
  }

  /** Sends the script the signal that `docker stop` sends. */
  stop(): void {
    this.#process.kill("SIGTERM");
  }

  /** Resolves with the script's exit code once it exits, or null when a signal ended it. */
  async exitCode(): Promise<number | null> {
    await this.#exit;
    return this.#process.exitCode;
  }

  /** Whether `service` finished its own shutdown. */
  shutDown(service: Service): boolean {
    return this.#has(`${service}.stopped`);
  }

  /** Kills what still runs and deletes the scratch project. */
  dispose(): void {
    if (this.#process.pid !== undefined) killGroup(this.#process.pid);
    rmSync(this.#folder, { recursive: true, force: true });
  }

  #has(file: string): boolean {
    return existsSync(join(this.#folder, file));
  }
}

function killGroup(leader: number): void {
  try {
    process.kill(-leader, "SIGKILL");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ESRCH"))
      throw error;
  }
}
