<img data-illustration src="./.github/readme/demo.svg" width="100%" alt="Five sample engines, PostgreSQL, MongoDB, RethinkDB, MySQL and MariaDB, then the coffee shop's 12 tables appear one by one as back office pages: customers, products, orders, order items, payments, shipments, returns, reviews, coupons, categories, tickets and subscriptions. Caption: Sample data. Real back office.">

<div align="center">

# AntelopeJS DMS connect demo

**Try the Connect flow on a sample PostgreSQL, MySQL, MariaDB, MongoDB or RethinkDB database, and watch the assistant generate the back office.**

[AntelopeJS DMS](https://github.com/AntelopeJS/dms) · [Docs](https://dms.antelopejs.com/docs) · [Discord](https://discord.gg/g4pFt6eXqu)

<a href="https://github.com/AntelopeJS/dms"><img data-illustration alt="Star AntelopeJS DMS" src="https://img.shields.io/github/stars/AntelopeJS/dms?label=Star%20AntelopeJS%20DMS&style=for-the-badge&labelColor=000000&color=000000&logo=github"></a> <a href="https://discord.gg/g4pFt6eXqu"><img data-illustration alt="Discord" src="https://img.shields.io/badge/Discord-18181B?logo=discord&style=for-the-badge&color=000000"></a>

</div>

This demo starts [AntelopeJS DMS](https://github.com/AntelopeJS/dms) next to a sample database: the online orders of a coffee brand, in 12 tables. The same data exists in PostgreSQL, MySQL, MariaDB, MongoDB and RethinkDB, so you can compare what the assistant generates from each.

Starting your own project instead? Use [`template-dms`](https://github.com/AntelopeJS/template-dms).

## Quick start

<img data-illustration src="./.github/readme/quickstart.svg" width="100%" alt="A terminal types npx @antelopejs/core project init demo --template dms-connect-demo, then cd demo and docker compose up. The DMS reports ready and points to the onboarding link. Caption: Two commands. One back office.">

You need git, Node.js 24 and Docker with Compose v2.

```bash
npx @antelopejs/core project init my-demo --template dms-connect-demo
cd my-demo
git add -A
git commit -m "chore: initial commit"
docker compose up
```

`project init` leaves a git repository with no commit. The first commit lets [Start over](#start-over) restore `antelope.config.ts`.

Then [create the administrator and connect a sample database](#connect-a-sample-database).

## Pick a sample database

Run one command, then paste its connection string into the **New mockup** page, as [Connect a sample database](#connect-a-sample-database) shows.

**PostgreSQL**, with `docker compose up`:

```
postgres://dms_reader:dms_reader@sample-db:5432/shop
```

**MySQL**, with `docker compose --profile mysql up`:

```
mysql://shop_reader:shop_reader@sample-mysql:3306/shop?allowPublicKeyRetrieval=true
```

The sample serves no TLS, so MySQL refuses the password unless the string ends with `?allowPublicKeyRetrieval=true`. Use that option only for a database on your own machine.

**MariaDB**, with `docker compose --profile mariadb up`:

```
mysql://shop_reader:shop_reader@sample-mariadb:3306/shop
```

**MongoDB**, with `docker compose --profile mongodb up`:

```
mongodb://shop_reader:shop_reader@sample-mongodb:27017/shop?authSource=admin
```

**RethinkDB**, with `docker compose --profile rethinkdb up`:

```
rethinkdb://shop_reader:shop_reader@sample-rethinkdb:28015/shop
```

The PostgreSQL sample always starts, because the others are copied from it. To get several, pass several profiles, such as `docker compose --profile mysql --profile mongodb up`. Each account is read-only.

A project holds one database engine at a time. To try another sample, [start over](#start-over).

## Connect a sample database

1. Open the onboarding address that the backend prints at start. With Docker, it is in the `dms` log. Without Docker, it is in the `pnpm dev` terminal:

   ```
   [DMS] No owner exists yet. To create it, open http://localhost:3001/onboarding?token=...
   ```

   The address opens the setup wizard. There are no default credentials, so create the administrator account there. The password needs at least 8 characters, with an uppercase letter, a digit, and a special character. If you set `DMS_SETUP_TOKEN`, the log shows `<DMS_SETUP_TOKEN>` in place of the token, and you use your own value.

2. On the last step of the wizard, press **Create your first mockup**. The **New mockup** page opens. Until you build a page, the home page also has a **Create a mockup** button that leads there.
3. Under **Which AI do you use?**, choose Claude or Codex, press **Continue**, and sign in. The assistant runs on your own subscription.
   - **Claude** asks you to run `claude setup-token` in a terminal on your machine and paste the token it prints. It needs the Claude Code CLI on that machine.
   - **Codex** signs in with your ChatGPT account through **Continue with ChatGPT**. With Docker, the page that ChatGPT sends you back to does not load. Open **DMS running on another machine?**, then paste that page's address.
4. Under **Database (optional)**, set **Draw it over** to **Connect a new database…**. Pick the **Engine** of your sample, paste the connection string from the list above into **Connection URL**, and press **Connect and analyse**.
5. The project reloads to load the connection. Wait until **Draw it over** shows **No database** again, then choose your connection in that list, such as `shop · postgresql · shop`. Keep **Access** on **Read only**.
6. Fill in **Describe it** and **Title**, then press **Create the mockup**. Do this after the connection, because connecting clears both fields.
7. The mockup opens and the assistant gets your request in its chat. Review the pages it draws, comment on them, then press **Build it**.

Connecting changes three places in the repository:

- `antelope.config.ts` gets the `builder-db-shop` driver module and the `builder-db-shop-tables` module, and the `dms` module records the connection.
- `.env` gets `BUILDER_DB_SHOP_URL`. Git ignores `.env`.
- `modules/builder-db-shop-tables/` is the module for the tables and pages of your database. It is empty until the assistant builds them.

The mockup itself is saved under `mockups/`.

## Generated pages start read-only

A table built over a read-only connection gets list, detail, and export routes, and no create, edit, or delete route, until you ask the assistant to let its rows be edited. Each sample account can only read.

## The assistant

The assistant runs a coding agent in this project's folder, Claude Code or Codex. Open its chat with `Ctrl` `Shift` `K`, or with **Assistant** on the right edge of the dashboard. Its settings are under **Modules** > **Assistant** > **Settings**. A new chat starts in **Code mode**, where the assistant reads and edits the project's code. To limit it to the builder's blocks, pages, and tables, choose **MCP mode** under the message box.

The assistant stores the login under `~/.config`. With Docker, that folder is in the `home` volume, so the login survives a restart. To skip the sign-in, for example in CI, put `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) in a `.env` file next to `compose.yaml`. It overrides the stored login.

The `.antelope` folder, where the build writes its state and the DMS keeps uploaded files under `file-storage`, is in the `antelope` volume and not in the project folder.

On Linux, the container runs as the user who owns the project folder, whatever its user id, with Docker Engine, rootless Docker and Docker Desktop alike. The files it writes into the project, such as `dist`, `antelope-lock`, `.mcp.json`, `.codex` and the pages under `modules/`, belong to you.

To run a command in the running container, pass `-u node` so it runs as that same user:

```bash
docker compose exec -u node dms pnpm add <package>
```

Without `-u node`, `docker compose exec` runs as root, and with Docker Engine the files it writes belong to root, which the DMS cannot then rewrite.

The image holds its own copy of the scripts under `docker/`. After you edit them or the `Dockerfile`, run `docker compose up --build` to use the new version.

`docker compose down -v` deletes every volume of the stack, not only `antelope`:

- `antelope`: the build state and the uploaded files.
- `node_modules`: the installed packages. The next start installs them again.
- `home`: the stored Claude or Codex login and the pnpm store.
- `mongo`: the DMS's own data, its accounts, roles and settings.
- `sample-db`, `sample-mongodb`, `sample-rethinkdb`, `sample-mysql`, `sample-mariadb`: the sample databases. The next start seeds them again.

The first start in development also writes `.mcp.json` and `.codex/config.toml`. When you [run the DMS without Docker](#run-the-dms-without-docker), the Claude Code and Codex sessions you open in the project reach the same DMS tools through them. With Docker, a session on your machine cannot: the launcher and the backend are inside the container. Use the assistant of the dashboard instead. Git ignores both files: the runtime writes them again on each machine's first run, so the template ships neither. They hold only a relative path to a launcher under `node_modules`, with no machine path and no secret. [MCP server](https://dms.antelopejs.com/docs/ai-and-claude-code/mcp-server) explains them.

<a href="https://github.com/AntelopeJS/dms"><img data-illustration src="./.github/readme/star-strip.svg" width="100%" alt="Liked the demo? A star helps other developers find AntelopeJS DMS."></a>

## More

<details>
<summary><b>What the stack runs</b></summary>

### What the stack runs

`docker compose up` starts three containers, after a short-lived one that prepares two folders. Each profile adds a database and a short-lived seeding container.

| Service                                                        | Image                     | Role                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dms`                                                          | `node:24-bookworm-slim`   | The DMS backend and the dashboard on [http://localhost:3001](http://localhost:3001). It loads `@antelopejs/dms`, which brings the builder, the MCP server and the mockups in development, the AI assistant (`@antelopejs/dms-assistant`), and the infrastructure modules they need. Nothing else. |
| `folders`                                                      | built from `Dockerfile`   | Creates `.antelope` and `node_modules` in the project folder as the user who owns it, then exits. Without it, Docker creates them as root on Linux, and the DMS cannot then run [without Docker](#run-the-dms-without-docker).                                                                    |
| `mongo`                                                        | `mongo:9`                 | The DMS's own data: accounts, roles, settings. It is separate from the MongoDB sample.                                                                                                                                                                                                            |
| `sample-db`                                                    | `postgres:17-alpine`      | The PostgreSQL sample, with 12 tables: customers, categories, products, coupons, orders, order items, payments, shipments, returns, reviews, support tickets, and subscriptions. It holds about 3,000 orders from May 2025 to October 2026. Every amount is an integer count of US cents.         |
| `sample-mongodb`                                               | `mongo:9`                 | The MongoDB sample, with the same 12 tables as 12 collections. Profile `mongodb`.                                                                                                                                                                                                                 |
| `sample-rethinkdb`                                             | `rethinkdb:2.4`           | The RethinkDB sample, with the same 12 tables. Profile `rethinkdb`.                                                                                                                                                                                                                               |
| `sample-mysql`                                                 | `mysql:26.10`             | The MySQL sample, with the same 12 tables, their keys and their foreign keys. Profile `mysql`.                                                                                                                                                                                                    |
| `sample-mariadb`                                               | `mariadb:13.1`            | The MariaDB sample, with the same 12 tables as MySQL. Profile `mariadb`.                                                                                                                                                                                                                          |
| `seed-mongodb`, `seed-rethinkdb`, `seed-mysql`, `seed-mariadb` | built from `sample-seed/` | Read every table from `sample-db` and write it into the matching sample, then exit. They skip a sample that is complete, and complete one that an earlier run left unfinished.                                                                                                                    |

The `dms` container mounts this repository. Code that the assistant writes lands in your project, and you can commit it. On Linux, the container writes as the user who owns the project folder.

The stack uses placeholder secrets such as `jwtSecret: "dev"`, and its ports listen on `127.0.0.1`. The sample databases publish no port, except in [the host setup](#run-the-dms-without-docker), where `compose.host.yaml` publishes the ports of the MongoDB of the DMS and of every sample on `127.0.0.1` only. Keep the stack on your own machine.

</details>

<details>
<summary><b>Run the DMS without Docker</b></summary>

### Run the DMS without Docker

The sample database still runs in Docker. Only the DMS runs on your machine. You need git, Docker with Compose v2, Node.js 24, and pnpm 10.34.10.

- Node.js 24 is the version in `.nvmrc`.
- pnpm 10.34.10 is the version that `packageManager` in `package.json` pins. Node.js 24 includes corepack, and `corepack enable` makes the `pnpm` command use that version.

Create the project. The command skips the dependency install, so run `pnpm install` yourself:

```bash
corepack enable
npx @antelopejs/core project init my-demo --template dms-connect-demo
cd my-demo
pnpm install
```

Make the first commit of the [Quick start](#quick-start) now, so that [Start over](#start-over) can restore `antelope.config.ts`.

Start the MongoDB of the DMS and the PostgreSQL sample. `compose.host.yaml` publishes their ports on `127.0.0.1`, which the default stack does not:

```bash
docker compose -f compose.yaml -f compose.host.yaml up -d --wait mongo sample-db
```

If port 27017 or 5432 is taken on your machine, set `MONGO_PORT` or `SAMPLE_DB_PORT` to a free port in that command. Then start the backend with `MONGODB_URL=mongodb://localhost:<MONGO_PORT> pnpm dev`, and use the same port in the connection string below.

Run the backend and the dashboard in two terminals. In the first terminal, start the backend:

```bash
pnpm dev
```

Wait until the log prints `Constructed modules`. In the second terminal, start the dashboard:

```bash
pnpm frontend:dev
```

Open [http://localhost:3001](http://localhost:3001) when the log prints `Local: http://localhost:3001/`, then follow [Connect a sample database](#connect-a-sample-database) with one change. The DMS reaches the sample through your machine, so the connection string uses `localhost` and the published port:

```
postgres://dms_reader:dms_reader@localhost:5432/shop
```

To use another sample, start its database with its profile, then run its one-shot seed, for example:

```bash
docker compose -f compose.yaml -f compose.host.yaml --profile mongodb up -d --wait sample-mongodb
docker compose -f compose.yaml -f compose.host.yaml --profile mongodb run --rm seed-mongodb
```

Its connection string on your machine is:

| Sample    | Connection string                                                                  | Port variable           |
| --------- | ---------------------------------------------------------------------------------- | ----------------------- |
| MongoDB   | `mongodb://shop_reader:shop_reader@localhost:27018/shop?authSource=admin`          | `SAMPLE_MONGODB_PORT`   |
| RethinkDB | `rethinkdb://shop_reader:shop_reader@localhost:28015/shop`                         | `SAMPLE_RETHINKDB_PORT` |
| MySQL     | `mysql://shop_reader:shop_reader@localhost:3306/shop?allowPublicKeyRetrieval=true` | `SAMPLE_MYSQL_PORT`     |
| MariaDB   | `mysql://shop_reader:shop_reader@localhost:3307/shop`                              | `SAMPLE_MARIADB_PORT`   |

Press `Ctrl` `C` in each terminal to stop the DMS. To stop the containers, run `docker compose -f compose.yaml -f compose.host.yaml down`.

</details>

<details>
<summary><b>Start over</b></summary>

### Start over

To return to an empty DMS and fresh sample databases, stop the stack and delete its volumes, then undo the generated changes. Pass the same `--profile` flags that you started with. If you put `CLAUDE_CODE_OAUTH_TOKEN` in `.env`, copy it first, because the last command deletes that file:

```bash
docker compose down -v
git checkout -- antelope.config.ts
rm -rf modules mockups .env
```

If you ran the DMS on your machine, stop it and run `docker compose -f compose.yaml -f compose.host.yaml down -v` instead of `docker compose down -v`.

</details>

<details>
<summary><b>Files and sample data</b></summary>

### Files

| Path                             | Content                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `compose.yaml`                   | The services, the `mysql`, `mariadb`, `mongodb` and `rethinkdb` profiles, and the volumes.                                                                                                                                                                                                                                                                                                    |
| `compose.host.yaml`              | Publishes the ports of `mongo` and of every sample database on `127.0.0.1`, for running the DMS on your machine.                                                                                                                                                                                                                                                                              |
| `Dockerfile`                     | The `dms` image: Node 24 and the pnpm version that `package.json` pins.                                                                                                                                                                                                                                                                                                                       |
| `docker/start.sh`                | Installs the dependencies, starts the backend, waits until its API answers, then starts the dashboard. When one of the two exits, it stops the other and the container.                                                                                                                                                                                                                       |
| `antelope.config.ts`             | The DMS modules and their configuration.                                                                                                                                                                                                                                                                                                                                                      |
| `src/`                           | This project's own module, which declares no page.                                                                                                                                                                                                                                                                                                                                            |
| `sample-db/`                     | The image of the PostgreSQL sample, its SQL, and a read-only role.                                                                                                                                                                                                                                                                                                                            |
| `sample-mongo/`                  | The image of the MongoDB sample and the script that creates its read-only account.                                                                                                                                                                                                                                                                                                            |
| `sample-seed/`                   | The seeding script. It reads the tables from `sample-db` and writes them into the MySQL, MariaDB, MongoDB or RethinkDB sample. `mysql-schema.sql` declares the MySQL and MariaDB tables. The RethinkDB script writes every numeric `_id` column as a string, because the Builder declares relation columns as strings. The MySQL, MariaDB and RethinkDB scripts create the read-only account. |
| `scripts/generate-sample-db.mjs` | Writes `sample-db/01-shop.generated.sql`. The data is generated with a fixed seed, so every run produces the same file.                                                                                                                                                                                                                                                                       |

### Sample data

The sample data is invented. `scripts/generate-sample-db.mjs` generates `sample-db/01-shop.generated.sql` and needs no network. Run `node scripts/generate-sample-db.mjs` after you change it or one of the `scripts/sample-db-*.mjs` modules, and commit the new SQL file. The MySQL, MariaDB, MongoDB and RethinkDB samples hold the same rows, copied by `sample-seed/seed.mjs` from the PostgreSQL sample.

</details>

## Licence

[Apache-2.0](LICENSE)
