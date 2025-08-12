// Cross-platform backend test runner (Node). Usage:
//  - npm run test        -> docker-compose exec backend pytest -q (stack must be running)
//  - npm run test:run    -> docker-compose run --rm backend pytest -q (one-off container)
//  - npm run test:local  -> run pytest -q locally (requires Python deps installed)

import { execSync } from "node:child_process";

const cmd = process.argv[2] || "exec";

const run = (command) => {
  try {
    execSync(command, { stdio: "inherit", env: process.env });
  } catch (e) {
    process.exit(e.status || 1);
  }
};

switch (cmd) {
  case "exec":
    run("docker-compose exec backend pytest -q");
    break;
  case "run":
    run("docker-compose run --rm backend pytest -q");
    break;
  case "local":
    run("cd backend && pytest -q");
    break;
  default:
    console.error(`Unknown test mode: ${cmd}`);
    process.exit(1);
}