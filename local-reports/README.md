# Plane · Deadline tracker

Find overdue work and see what is due next. Change the reference date to plan a handoff or review a sprint.

This offline companion was added to the [sammi1223 fork](https://github.com/sammi1223/plane) on 2026-12-25 with AI assistance. [Upstream Plane](https://github.com/makeplane/plane) retains its original attribution and licensing. This addition runs independently of the server and does not change application routes.

## Try it locally

1. Download [index.html](index.html) with the GitHub **Download raw file** button and open it in a browser. The page starts with synthetic examples.
2. Choose **Open JSON file** to read an authorized local export. Supply an array or an object containing a `results` array. Use a single snapshot up to 10 MiB. Combine pages without repeating IDs.
3. Filter the table and export matching rows as JSON. Summary cards reflect the full selection before text search. Data stays in memory. Treat the results as sensitive if the input is private.

Use the Plane work-items list with expand=state. Include id, name, target_date (YYYY-MM-DD or null) and state.group. Closed, canceled, archived and draft work is excluded. Dates use UTC calendar days. The due window includes today and day seven.

[Upstream API source](../apps/api/plane/api/serializers/issue.py) · [DOM tests](report.test.cjs)

## Run the tests

Copy `index.html` and `report.test.cjs` to an empty directory outside the monorepo. With Node.js 24+ installed, run the following there.

```sh
npm install --no-save jsdom@31.0.1
node --test report.test.cjs
```

The tests use isolated jsdom documents and synthetic fixtures. They need no application backend or credentials.
