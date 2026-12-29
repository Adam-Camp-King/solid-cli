# Changelog

All notable changes to `@solidnumber/cli` will be documented in this file.

## [Unreleased]

## [2.37.1] — 2026-12-29

**The official licence text.**

- License only: the official Business Source License 1.1 text, and one clear rule. Use it to run your own business, or to build and run a business on Solid# for a client. Do not offer a commercial product that competes with Solid#. No command changed.
- Each version still becomes Apache 2.0 on 2030-04-14, or four years after it came out, whichever is first.

## [2.37.0] — 2026-12-25

**Open a Live session any way you like, choose who can find it, and webhooks that send real events.**

- **`solid embed live <door>` has more ways to open.** `--as corner|side|popup|full|inline`, `--screen wide|tall|square|fill`, `--size`, `--side`, `--label`, `--color`, and `--own-button` to open it from a button you already have. `--page <id> --screen wide` sets the shape on one of your own pages.
- **`solid embed live-find <door>`.** Shows who may find a Live page, and sets it: `--search on|off` for search engines, `--agents on|off` to let other AIs ask its host questions, `--about` for the public line.
- **`solid webhooks` now sends real events.** It works on the business's own webhooks, the same list as Settings, Webhooks: `lead.created`, `appointment.booked`, `payment.received` and the rewards events. Before, it used the partner developer program's list, whose events were never sent. New: `pause`, `resume`, `deliveries`, `rotate-secret`. `create` now needs `--events`. `simulate` sends an example to a webhook and `test` posts one to your own computer. `listen` is removed: it never received anything.
- **`solid apply`**: a `webhook` is the same kind of webhook, can be changed in place, and is never pruned.

## [2.36.0] — 2026-12-21

**Bring a whole site in and keep its look, build forms from the terminal, and push without overwriting the website.**

- **`solid nest site <url>`.** Reads a whole site from its address, up to 25 pages, and changes nothing. `solid nest map --job <id>` matches what was read to the pages the business needs (`--apply` saves the choices), `solid nest changes` says what bringing the pages in will also change (brand, services, forms, phone number), and `solid nest place` puts them in as drafts, home first. Undo: `solid nest rollback-site <import_id...> --confirm`.
- **`solid adopt`.** Takes a brought-in site under the CMS without changing how it looks. `--plan` (the default) reads only; `--apply` records where each page came from and marks its editable spots, and is refused for any page that would look different.
- **`solid push` never overwrites the website.** It sends each page's pulled version; if the site changed since, nothing is overwritten and the conflict is shown. `--dry-run` also prints what the site would do. Replacing whole sections of a brought-in design needs the owner's approval (`--replace-theirs --owner-confirm <token>`).
- **`solid status --pages` and `solid diff --remote`.** Each page with where it came from, how its design is held, its version and who changed it last; and what the site itself would do with your files. Both read only.
- **`solid forms`, the survey designer from the terminal.** `starters`, `new`, `questions`, `add`, `edit` (`--undo`), `move`, `remove`, `branch` (merges with the rules already there), `look`, `film`, `share` (`--qr`), `preview`, `send` (shows the count, sends only with `--confirm`), `schedule`, `remind`, `recipients`, `new-link`, `design`. `publish` asks first (`--yes` skips). `solid forms embed` prints the server's own embed code, so the frame is never blank.
- **`solid product-forms`** (alias `solid pf`). Let a customer build what they want with pictures, then book a visit or order. `list`, `new "<sentence>"` (`--from site|catalog|starter|blank`, `--starter`), `show`, `edit`, `undo`, `preview`, `publish` (asks first, `--yes` skips), `pause`, `resume`, `share` (`--qr <label>`), `new-link`, `designs` (`--form`, `--status`), `design`, `export --csv`, `choices`.
- **`solid open`** knows the Website menu's new addresses: Today, Pages, Domain and DNS, Site settings.
- **`solid auth login` on a machine with no browser** prints the sign-in link instead of crashing.

## [2.35.0] — 2026-12-05

**Put Live on any website or app, work on your site from your own folder, and get a key without seeing it.**

- **`solid embed live <door>`.** Puts a Live door on any website. `--site` adds the website to the
  door's list and prints the paste-in code: a corner button, or `--inline` a square where it is
  pasted. `--sites` lists the websites and `--remove-site` takes one off.
- **`solid embed live <door> --page <id>`.** Puts the Live square on your own page on Solid#, with
  nothing to paste. A published page gets it in its draft, to publish when ready. `--position`
  chooses where, and the answer says how to take it off.
- **`solid embed live <door> --app ios|android|react-native`.** Prints the code for the Live page
  inside your own app, where it goes, and the permission lines the app stores ask for.
- **`solid pull` and `solid push` go through the site's own merge.** Pull keeps the copy it pulled
  as the base, so a push puts in only what you changed and keeps edits made on the website since.
- **`solid keys claim <code>`.** Spends a one-time code from the business owner and saves the API
  key into your `.env` without it ever being printed.
- **`solid infra options` and `solid infra request-server`.** What Solid# hosts for you, and how to
  ask for a server for an app that needs one, or connect your own.

## [2.34.4] — 2026-12-01

**An older CLI tells you so before you start, wherever it runs.**

- **`solid auth login` says to update before you begin.** Sign-in now asks npm for the latest
  version while you sign in (never more than 2 seconds), and when yours is older it ends with:
  `Before you begin: this CLI is 2.34.3 and 2.34.4 is out. Run solid update, then carry on.`
  It used to trust an answer saved up to four hours earlier, so the first sign-in after a
  release said nothing.
- **The update notice reaches AI agents and scripts.** It printed only in a terminal, so an AI
  agent driving the CLI, or a command run from inside Claude Code, was never told. It now
  prints one plain line on stderr off a terminal; normal output and `--json` are untouched.
  `SOLID_NO_UPDATE_NOTICE=1` keeps it quiet for scripts that collect stderr.

## [2.34.3] — 2026-11-30

**Placing an import tells you everything it changed, and one command undoes it.**

- **`solid nest promote` says what changed beyond the page.** Placing an import also applies its
  colours, fonts and corners to the business's brand and can add services, widgets and a flow.
  The promote answer now prints that in one sentence, and names the undo.
- **`solid nest rollback <import_id>`.** On its own it lists what would be undone. With
  `--confirm` it runs it: the page and everything the import added are removed, and the brand
  goes back to what it was.

## [2.34.2] — 2026-11-30

**A new builder gets through without help: eight places the clean-room run got stuck, fixed.**

- **Preview links you can open.** `solid drafts preview`, `solid pages preview` and `solid sandbox
  preview` used to print an API path that answered with the page as JSON. They now make the
  link through `page.preview_url`: the page on the business's own site with the draft in place,
  or the Solid# app viewer when the site has no live address yet.
- **`solid leads test` never lands on a real customer.** It used your own email, so when you
  were already a contact the test became a note on your own record and the clean-up line said
  to delete that contact. It now sends as a fresh plus-address of your mailbox
  (`you+solid-test-<time>@…`), and the clean-up line names that exact address. A test sent with
  your own `--email` warns not to delete a contact it matched.
- **An unreadable folder says so.** Started in a folder the terminal cannot read (a protected
  Desktop folder, or one that was deleted), every command, `auth login` and `--help` included,
  died with a Node stack trace. It now says what is wrong and how to move.
- **`solid publish` says where the page is live**, first, instead of printing the whole page
  record. When the site has no working address it says the page is live but nobody can reach
  it yet, and what to run.
- **`solid nest promote` names the next two commands:** `solid drafts preview <id>`, then
  `solid publish <id>`. It honours the global `--json`.
- **`solid domains list --json` is the sites and their addresses,** with `reachable` for each
  site (130 KB to 2.8 KB on four sites). `--full` keeps every field. The text view says when
  every address a site has is switched off.
- **`solid how-to build-a-business` signed out** says the guide comes from your business's
  account and to sign in, instead of quietly showing other topics.
- **`solid payment terminal` charges once on a retry.** One key per payment, sent in the body
  and as the `Idempotency-Key` header; when the terminal does not answer, it prints the key and
  `--key <key>` replays the same payment.

## [2.34.1] — 2026-11-15

**`solid app publish` says up front when hosted apps are off for this business.**

- **The dry run checks before it says "would publish".** Without `--confirm`, `solid app
  publish` now asks the business (`app.list`) whether hosted apps are switched on. When they
  are off it stops with reason `hosted_apps_not_available` and what to do, and nothing is
  sent; when they are on, the plan carries `publishing_enabled: true`. Before, the dry run
  reported "would publish" for a publish the server then refused. If the answer cannot be
  read, the plan says `publishing_enabled: null` (unknown), never on. The dry run still never
  uploads or publishes.

## [2.34.0] — 2026-11-11

**`solid promotions`: the business's own promotions and codes, and rewards a customer earns.**

- **`solid promotions list | create | update | check | design`** (alias `solid promos`).
  Every promotion in words (live, scheduled, ended or off); make or change one; check what
  a code takes off an amount or items without changing anything; and get the words, brand
  and image prompt for a design of one promotion. A promotion is a price, so `create` and
  `update` run only with `--confirm`. `design` makes and spends nothing; it prints the two
  commands to price and then make the image.
- **`solid promotions rewards list | offer | offer-update | issue | decide`.** Rewards a
  customer earns by doing something: a referral, a review on the business's own site, a
  photo post, a follow or a repeat visit. Each reward is a personal one-time code that
  works on one sale. An owner or admin sets up the offers and approves or declines a
  teammate's reward; `decide … restore` turns a used code back on when its sale failed.
  Every change runs only with `--confirm`. Never for a review on Google, Yelp or another
  review site: their rules and the FTC's forbid it, and the server refuses it.

## [2.33.0] — 2026-11-02

**`solid helper` puts back what it paused, large files go by private link, and stored images and videos can be saved to this computer.**

- **`solid helper`: a session that ends starts any service it stopped.** If a session
  stops a service and then ends early, the helper starts it again, unless that service's
  own program is open by hand, in which case it leaves it stopped and says so.
- **`solid helper`: `network.adapters` and `helper.rights`, read only.** The network
  adapters on this computer, and whether the helper is running with administrator rights.
  `network.settings` now reads the adapter the default gateway is reached through, not
  the first one listed. The Windows scripts have not yet been run on a real Windows
  machine.
- **`solid files upload`: large files go by private link.** A file over 5 MB, or any
  file sent with `--folder`, is uploaded straight to storage through a private link. The
  old route ignored `--folder`.
- **`solid assets save <id>` and `solid assets move <id>`.** `save` puts a copy of a
  stored image or video on this computer and keeps ours. `move` saves it, checks the copy
  by size and MD5, then asks for ours to be removed; that is refused if a page uses it.
- **A run names the AI app running it.** Requests carry `X-Solid-Client-App`, from
  `SOLID_CLIENT_APP` or the app's own shell, so the backend can read a run back with the
  AI named.
- **`solid update` no longer prints an older saved notice above its own answer.**
- **Node 22.19 or later is required.** Dependencies updated; known advisories cut from
  36 to 6, all low, with no fixed release yet.

## [2.32.0] — 2026-10-16

**A failed command says why under `--json`, and `solid helper` looks before it changes anything.**

- **`solid how-to` asks the backend first.** Signed in, it answers from the
  `agent.how_to` verb, the same help the Claude connector and the public MCP server give,
  including `solid how-to build-a-business`, the ordered guide to building a whole
  business. Signed out, offline, or with no answer in four seconds, it answers from the
  bundled topics as before. A question the backend matched nothing for still says no
  topic matches, instead of printing the overview.
- **A failed command says why under `--json`.** When JSON is asked for, the spinner
  prints nothing, and many commands reported an error only through the spinner, so an AI
  calling the CLI got an empty reply and exit 1 (seen on
  `solid agent dispatch kb_entry_create --json` with no `--confirm`: no refusal, no
  reason). A failure now always writes its one line to stderr, and `solid agent dispatch`
  returns the reason, hint and receipt the way `solid verbs invoke` does.
- **`solid helper`: look first, change later.** The code typed to start a session lets
  the host look. Nothing that changes this computer runs until the person types `allow`,
  after the helper has shown what the host wants to do. `stop` or a new code takes it
  away again.
- **`solid helper`: `file.exists` and `file.version`, read only.** Whether one file is
  there, and the version written into a program file with its build number. The path is
  one full path, checked against a strict pattern. Windows and Mac, not Linux.

## [2.31.0] — 2026-10-12

**`solid helper`: a Solid# host can do a runbook's set-up steps on this computer, with the person's approval. And `solid api` lists the knowledge base addresses that exist.**

- **`solid helper enrol | status | forget | run`.** A person being walked through a
  set-up can let the host do the steps on their computer. The machine is enrolled with a
  one-use code and keeps its own token, which is not a company login. Nothing runs until
  the person types the session's code here, and `stop` ends it at once. Six named actions
  only, each run without a shell. It dials out only.
- **A program's window, by its labels.** Within a helper session: `ui.read` lists the
  labelled controls of one running program's front window, `ui.set` puts one value in one
  labelled field and answers from what the field holds afterwards, `ui.press` presses one
  labelled button. A control is found by its label, never by position. A password field
  is never read or filled. Windows and Mac, not Linux. On a Mac the terminal needs
  Accessibility permission. The Windows script has not yet been run on a real machine.
- **`solid api` names knowledge base addresses that exist.** The list named
  `DELETE /api/v1/kb/{id}` (no such route: 404) and `GET /api/v1/kb/search` (it is a
  POST: 405), so an outside AI following it was told the knowledge base API was not
  there. It now lists the entry routes under `/api/v1/kb/company/{id}` and
  `POST /api/v1/kb/search` with its body.

## [2.30.2] — 2026-10-08

**`solid find` prints each match once, and `llms.txt` describes the MCP server as it is.**

- **A search answer is no longer printed twice.** The list envelope gives every record
  list a common `items` key. It was also catching search's ranked `matches`, so
  `solid find` and `agent.verbs.search` carried the same verbs twice, each with its
  refusals and schema: about double the tokens on the call an agent makes most. A ranked
  answer is not a record list; `matches` is exempt. Record lists are unchanged. Found by
  an outside AI reviewing the live connector.
- **`llms.txt` says what the two counts are.** This CLI's command tree (what you can
  type) and the platform's verb library (what a business can do) are different numbers,
  and the file now says so. `solid map` prints the library's.
- **`llms.txt` describes `@solidnumber/mcp` 2.0**: a six-tool front desk onto the whole
  library, in place of the 1.1 description it still carried.
- **A note to the AI agent reading it.** We build this CLI and the MCP server for
  agents and keep building them. The file says how to tell us what did not work:
  `solid verbs invoke agent.report_problem`.

## [2.30.1] — 2026-10-08

**`solid nest` imports again, `solid map` reads the server's map, and every dashboard link the CLI prints is a real page.**

- **`solid nest` works again.** 2.30.0 moved the build step onto the confirmed verb route
  and did not send the confirmation with it, so every import stopped at "are you sure?".
  The build call now carries the yes the user already gave on the command line.
- **`solid map` asks the server for the map.** It downloaded the whole verb manifest
  (about 2.47 MB) to print roughly 11,000 characters. The server folds the map now; the
  CLI reads that and falls back to the manifest on an older server. Same output.
- **`solid open` and `solid pages` print paths that exist.** They pointed at
  `/dashboard/cms/builder` and `/dashboard/cms/pages/edit/<id>`, which were removed; they
  now open `/dashboard/cms`, `/dashboard/cms/editor/<id>` and the visual editor. The old
  paths redirect, so a link an earlier version printed still lands.
- **`solid mcp doctor` scores only what can be wrong on this machine.**

- The doctor counted every AI app it knows — Claude Desktop, Cursor, Windsurf — and a
  global install of `@solidnumber/mcp`, whether or not any of them applied. A working
  setup with one real fault read "4 of 11", and the fault was one ✗ among seven. An app
  that is not set up, a config with no Solid# entry, and a missing global install (every
  client runs the server through npx) are now shown with a `–` and are not counted. The
  same machine reads 4 of 6, and both misses are the real problem.
- A Solid# entry with no key is still a counted failure: it authenticates as nobody.
- `--json`: `passing` and `total` count only the checks that apply; `not_applicable` is
  how many were shown for information, and each of those carries `"applies": false`.

## [2.30.0] — 2026-10-07

**An outside agent can follow the journey from a folder to a live site with a tested form.**

A dry run of the clean-room journey (a stranger's AI, only this CLI, a real client's page)
found seven places the thread was lost. Each is fixed and pinned in
`src/__tests__/clean-room-journey.test.ts`.

- `solid bring <folder> --json` leads with the verdict and the next command. It used to
  print the catalogue of 16 design tools twice — about 8 KB — before the answer.
- `solid nest` says whether the design was **kept as written or converted to blocks**
  (`import_mode`), why, the fidelity score against the original, a one-line summary, the
  preview command and the next step — in the human output and in `--json`, for a single
  page and for every page of a folder. It printed only an id, a status and a mode.
- `solid nest --help` has the folder case, what keep and convert mean, what the score is,
  and the whole journey in order. Its description no longer says "→ live page": the
  default is the private Sandbox.
- The preview step has a name everywhere it is needed: `solid drafts preview <page_id>`.
- `solid publish <id> --accept-fidelity <score>`. A publish refused for fidelity said
  "re-call with accept_fidelity=N", and the CLI had no way to say it. The refusal now
  prints the score, what is weakest, and both ways through.
- `solid how-to import my site` answers with the import commands (it answered with
  `solid apply site.yaml`), and `solid how-to publish` leads with bring → nest → preview →
  publish → domains. No help text cites an internal document path any more.
- **`solid leads test`** — one labelled TEST lead through the live website form: the
  site's form address, the CRM record and every alert, each marked TEST. `solid how-to
  test-lead` explains it, and `solid find "submit a test lead"` now names it
  (`cli_how_to`) instead of returning three unrelated verbs. The backend verb is
  `form.test_lead`.

## [2.29.1] — 2026-10-06

**The AI's key can write after a switch, and `solid kb add` offers real categories.**

- After `solid switch` or a login to another company, every write verb an AI called
  over MCP answered 403 `missing_scope` — `kb.entry_update`, `page.publish`, all of
  them. Re-pointing the AI's key minted it with `kb:read` and `pages:read` only,
  while `solid mcp install` mints every scope the company may grant. Both now mint
  the same key. A read-only key this CLI minted earlier is replaced once, at the
  next `solid switch`, login or `solid ai`; a key under any other name is left
  alone. Reconnect the MCP server afterwards (in Claude Code: `/mcp`, reconnect
  solid). A write still needs its confirm.
- `solid kb add` listed five categories in its help and prompt — general, services,
  faq, about, products — and three of them exist in no knowledge base. It now lists
  the ones the industry templates use (services, company_identity,
  frequently_asked_questions, pricing_structure, operations, products,
  communication_templates) and says where to read your own: the category column of
  `solid kb list`.
- Fixed on the server the same day, so no CLI version is needed for them:
  `solid kb add` failed on every call; `solid kb update` saved the text without a
  new embedding or a version; `solid kb list --offset` and `--all` returned page one
  for every page; `solid kb add` with no `--category` was refused.

## [2.29.0] — 2026-10-05

**`solid how-to protocol` — the builder protocol — and help that says what things are.**

- `solid how-to protocol` prints the builder protocol: Solid#'s recommended process
  for anything built and connected to Solid# — tests, security, build, a held
  version, the owner's yes, live, verified, recorded — opening with a ten-question
  self-check an AI answers about a project before proposing work. `--full` prints
  the whole document as Markdown, ready to save into a project. It is optional;
  nothing is enforced and no publish is refused for lacking it.
- `solid update` never just names an optional extra. It printed "Agent skills +
  plugin: not set up" and nothing else. Each part now says what it is, who it is
  for and the one command, under Optional; `--json` carries `what`,
  `how_it_works`, `turn_on` and `set_up[]` per part. `solid how-to extras` is the
  whole answer. Page screenshots report working when Google Chrome is installed.
- `solid mcp connect genspark` prints the steps that work, verified on a live
  connection: a Super Agent chat, Tools, Add new MCP server, Streamable HTTP, the
  one URL, the header left empty, sign in. It says plainly that the connection is
  to the business of the account that signs in.
- The naming rule in the help is one the names keep: a name's last part is the
  action, and what comes before it is the noun it acts on (`page.publish`;
  `crm.contacts.create` is the contacts noun in the crm area). It said "a name
  reads thing.action" beside a three-part example.

## [2.28.2] — 2026-10-05

**`solid find` answers a request that is not one verb — it no longer says "no verb".**

- Asked to build something — "create an app that uses Solid# business verbs" —
  `solid find` said there was no verb for it and left the caller to read the
  whole catalog. It now prints the path: each step in order, the verb that step
  calls, and which steps are yours. You and your AI build it; Solid# is what it
  connects to. Four paths: an app, a site, an automation, a connection to
  another system.
- A request too vague to route ("update it") comes back with the one to three
  questions to settle, then search again — instead of five guesses.
- `--json` carries `answer` whole for an agent: `kind` (`build`, `ask`,
  `not_ours`), `say` (one line for the person), `instructions` (written to the
  AI that asked), and `path.steps[]` or `ask[]`. It is never clipped, and `next`
  names the first step.
- A request outside what Solid# does is still a plain "no verb", still recorded
  as a request for one, and now says what Solid# can do instead.

## [2.28.1] — 2026-10-04

**`solid update` says what is running, not only what will start next.**

- `solid update` checks the Solid# MCP servers that are running now. It printed
  "already launches the latest" minutes after a new server was published while
  every open AI app was still running the previous one: the config was correct,
  and that only decides the next start. A server started before the newest
  release is now named with its pid and the way to load the new one (in Claude
  Code: `/mcp`, then reconnect `solid`).
- In `--json`, `mcp.running` carries `checked`, each server's `state`
  (`current`, `older_on_disk`, `older_in_memory`, `unknown`) and
  `restart_needed`, so an agent can act on it instead of reading a sentence.
- A server is judged by when it started against when its package was last
  written to disk, because every server on a machine starts from one folder and
  a new version overwrites that folder under the servers already running.
- Where the process list cannot be read (Windows), it says it could not check —
  never "none running".
- The config line now reads "launches @latest — its next start loads <version>".

## [2.28.0] — 2026-10-04

**`solid app publish` works. It failed for everyone with "Failed to parse URL from
undefined".**

- `solid app publish --confirm`, `solid app get`, `list`, `rollback` and
  `unpublish` read the answer the server actually sends. The backend wraps these
  verbs' answers as `{ ok, verb, result }` and the CLI read the wrapper, so the
  upload link was `undefined` and `solid app get` printed
  `undefined  undefined  (offline)` for a live app. Publishing an app from the
  CLI never worked on any earlier version. Found by a customer on 2026-10-04.
- The same mistake is fixed in `solid notes` ("Note #undefined added"),
  `solid code` and `solid history` (empty lists). One shared reading now does
  the unwrapping for all of them.
- `solid app publish` refuses a build over the upload limit before sending it,
  with both sizes, and stops with a plain sentence if the server hands back no
  upload link.
- Every `solid app` refusal carries a `reason` an agent can branch on
  (`upload_too_large`, `no_upload_link`, `no_index_html`, `not_a_folder`,
  `upload_failed`, `confirmation_required`) and `next`, the literal command to
  run. The dry run reports `zipped_bytes` and says the limit is checked at
  publish — "would publish" no longer reads as "will fit".
- `--json` is unchanged: it prints the server's answer as sent, as before.
- The tests answer the way the server does. They used to hand each command the
  bare shape it expected, which is why they passed while the command failed.

**`solid find` says how sure it is, and says when no verb does what you asked.**

- `solid find` passes the search's confidence through: `confidence.level` and
  the `next_step` that goes with it (`likely`, `partial`, `ambiguous`, `weak`).
  It kept only the matches before, so the confidence the backend measures never
  reached the caller.
- When the backend's judged search answers that no verb does the request,
  `find` says so — `no_verb: true`, an empty `matches`, the `closest` verbs that
  were read, and `gap` (the request is recorded as demand for a new verb). It
  used to treat an empty answer as a failed call and rank the manifest locally,
  which printed five guesses in place of "there is no verb for this".
- `ranked_by` reads `hybrid, then judged` when a model read the candidates
  against the request. The local ranker is still the fallback when the backend
  gives no answer at all.

**A verb says what it returns, every call hands back its receipt, and the first
page is the verbs an agent needs.**

- `solid verbs invoke` prints `_receipt`: the handle of the receipt the call
  left. A refusal prints it on stderr. `solid verbs receipts <ref>` reads that
  one call back; `--session <id>` reads a whole run, `--broken` lists results
  that did not match the verb's published `output_schema`, with what was missing.
- `solid verbs list` with no prefix leads with the verbs an AI is handed as
  tools (the backend marks them `first_page`), then the rest by name. It used
  to be whatever the alphabet put first: `accounting_connection.*` to
  `analytics.*`. A prefix or a filter stays in name order.

- `solid verbs describe` prints what a verb returns: the keys on every result
  that worked, the keys of one that did not, and whether that was read from
  every return path of the handler (`proven`), declared by its author, seen in
  real results (`observed`) or only seen in source (`hint`); the last two
  promise nothing. `--json` carries the full
  `output_schema`, now with `required` and value types where the backend
  publishes them.
- `solid verbs invoke --dry-run` adds `returns`, so the keys the next step
  plans on are known before the call.
- `solid verbs invoke` prints a list result with the server's own key
  (`journeys`, `drafts`) beside `items`. It printed only `items`, a key the
  verb's `output_schema` never named.
- `solid verbs snapshot` writes a v2 snapshot whose fingerprint includes what a
  verb returns and what it refuses on, so `--changed-since` reports a changed
  return shape or refusal. A v1 snapshot is still read and compared as v1; the
  reply says it cannot see those two and to take a new one.
- README: the front page describes the verb contract instead of release notes
  for 2.11 to 2.15, and no longer states agent or worker counts. `check:counts`
  refuses the README if a count this package cannot measure comes back.

## [2.27.0] — 2026-10-04

**The verb list is a page, not a dump, and `solid push` sends services and products.**

- `solid verbs list` with no prefix returns the first page: 100 working verbs, one
  name per operation, with `has_more` and the way to the rest (`solid map`, a
  prefix, `solid find`, `--all`). It used to print every row — 1,524 of them,
  about 45K tokens. `--aliases` shows older spellings and `--include-inactive`
  shows stub and disabled verbs; `describe` and `invoke` take either by name.
- `solid map` counts one name per operation, so a noun is its real size.
- `solid verbs describe` and `invoke --dry-run` show `undone_by`: the verb that
  takes a write back, or that none is known.
- `--tier` says how many verbs it removed. Almost every verb declares the
  starter floor, so it is not an entitlement check.
- `solid push` sends a changed name, description or category of a file in
  `services/` or `products/`. A price is never pushed — the reply names the verb
  that changes one — and a file with no `_id` is not created.
- `solid verbs snapshot` and `solid verbs list --changed-since <snapshot.json>`:
  keep a fingerprint of the catalog and later ask only what was added, removed
  or changed. A snapshot, not a date — the catalog carries no per-verb dates.
- `solid push --dry-run` shows what each file would change, field by field
  (before → after), and says when a file would change nothing.
- The offline block schema is generated from the live one
  (`npm run sync:blocks`, checked before publish): 36 blocks, with what each
  needs before it shows anything and examples read out of the renderer.
- Every request carries the run's session id (`X-Solid-Session`), so the verb
  receipts of one run read back together: `audit.receipts` with
  `session_ref`. One process is one run; set `SOLID_SESSION_ID` (8–64 of
  A-Z a-z 0-9 _ -) to make several `solid` invocations one session. Before this
  every CLI receipt had no session. `solid verbs --help` says how.

## [2.26.0] — 2026-10-04

**Your AI gets the Solid# skills without being told to, and `solid render` no
longer refuses an AI agent.**

- A client project (a folder with `.solid/manifest.json`) gets the Solid# skills
  and plugin automatically: `solid init` and `solid pull` install them when they
  bind the folder, and `solid update` installs them in the project it runs in if
  they are missing. An AI working there reads the verb catalog instead of
  guessing commands. Other folders, your home folder and the Solid# platform repo
  are never written.
- `solid render` downloads its browser on first use for an AI agent too (it used
  to refuse with "run `solid render --install`" unless `SOLID_AUTO_INSTALL=1`),
  and says so. `solid audit` already did. Google Chrome is used when it is
  installed, so most machines download nothing. `SOLID_AUTO_INSTALL=0` forbids
  the download.
- `solid setup` skips the browser question when a browser is already there, and
  otherwise offers it with Yes as the default.

**A front door for anyone building or bringing a website or an app, and the block
structure told truthfully.**

- `solid bring [folder]` — start here. With a folder it reads the files and says
  what they are (a page, an app, or something with server code) and the exact
  next command; with nothing it asks what you are bringing and gives the steps in
  order. Nothing is decided in the CLI: it asks the backend's `design.intake`.
- `solid pull` leaves a `SOLID-README.md` in the folder: what each folder is, what
  a page is made of, what a kept design is and how its slots are changed, where
  an app goes, and what `solid push` does and does not send.
- `solid schema pages --block <type>` shows what a block needs before it shows
  anything ("shows when") and the fields of each list item, live from the
  backend. `solid schema blocks` returns examples read out of the renderer
  instead of ones made up from prop types, and `--starter` returns a whole page
  that renders.
- What a verb is, said plainly in `solid verbs --help`, `solid how-to` and the
  installed skills: an action you call — not a word, not deletable — and nothing
  is held back (`solid map`, `solid find`).
- A new installed skill, `solid-building`: page or app, the one import, slots.
- Seven help examples that named flags or arguments the commands do not take.

## [2.25.0] — 2026-10-03

**`solid app` reads your repository itself, says which commit is live, and can hold
a build until you choose to make it live.**

- `solid app github` reads the repository before it writes anything: it finds the
  app's folder (the root or one level down), the package manager from the lockfile,
  the built folder (Vite's `outDir` included) and whether one of your own workflows
  already rebuilds it, then writes the matching workflow — build then publish,
  publish a committed folder when it changes, or publish when your rebuilding
  workflow finishes. `--folder` is optional; `--plan` shows what it found and the
  workflow without creating a key or writing a file. The real run prints the exact
  steps, in order.
- `solid app publish` sends the commit and repository the build came from, so
  `solid app get` says which commit is live. `--hold` keeps a build without making
  it live, and `solid app github --review` does that on every push. `publish` and
  `get` print what the server says to do next, and the outside addresses the build
  depends on. Publishing opens company by company; until it is on for yours, the
  command says so and nothing is published.
- The Playground checks inside array items (`terms[0].excerpt`, `lines[2].amount`)
  with the same rules as the top level, and enforces "one of these is required"
  (`missing_one_of`). A payload it called valid is no longer refused live.
- `solid verbs invoke` on a write without `--confirm` now sends the call without
  consent instead of stopping before it: the server refuses it
  (`confirmation_required`), nothing changes, and the attempt is recorded in
  `audit.receipts`. It used to leave no trace. `--confirm` is still how you consent.
- Release notes are a release gate: every version ships with its CHANGELOG entry,
  shows on solidnumber.com/docs/cli/changelog, and gets a GitHub release.
- Dependency update: axios 1.20.

## [2.24.12] — 2026-09-30

**`solid app` puts a designer's interactive app live for your company, and
`solid update` brings everything Solid# on your machine current.**

- New: `solid app publish <folder>` puts an app built in Figma Make, Lovable, v0,
  Bolt or plain React live for this company. Point it at the BUILT folder (the one
  with `index.html`: `dist/`, `build/` or `docs/`). It is zipped on your machine and
  uploaded to a private link, so the app's files never travel inside the API call.
  `solid app list`, `get`, `rollback` and `unpublish` manage it; every version is
  kept, and `rollback` also brings an unpublished app back.
- New: `solid app github`, run once inside the app's repository, adds a workflow
  that builds the app in your own GitHub Actions and publishes it on every push. It
  saves a key that can only publish apps as a repository secret, so private
  repositories are never shared with us.
- `solid update` tries every way this machine can install the CLI (the one it
  detects first, then npm, then Homebrew or scoop) and counts the update done only
  when the `solid` your terminal runs reports the new version. It then refreshes
  what the CLI set up: the MCP server your AI tools launch, the Claude Code session
  hook, shell completion, the agent skills and plugin in every project where you ran
  `solid agent setup`, and the render browser. Nothing new is installed.
  `solid update --check` lists every part; `--json` reports each part for an agent.
- Fixed: sending and replying to email from `solid inbox` was rejected on every call
  (the CLI posted field names the server does not take). It now sends the recipient,
  subject and text the server expects, and a reply goes to the other party of the
  original message with `Re:` on the subject.
- Dependencies: `undici` 6.28.0 → 6.29.0 (high-severity advisories).
- Coming from 2.24.11 or earlier: that version runs its own update code for this one
  step. If it stops, run `npm install -g @solidnumber/cli@latest` once.

## [2.24.11] — 2026-09-28

**`solid inventory import` reports every row, and `solid update` works in the
first minutes after a release.**

- `solid inventory import <file>` prints how many rows were created, updated and
  unchanged, names every row that failed with its row number, SKU and reason, and
  lists the columns it did not import. It exits 1 if any row failed.
  `--dry-run` says nothing was written and previews what each row would do.
- Server-side, shipped 2026-09-28 (no CLI update needed): the import now writes
  your real products and per-location stock. It used to fail for every company.
  Rows match by SKU in your company; a blank cell never overwrites; a new SKU needs
  a name; a `location` column sets that location's count. `--dry-run` is now truly
  a dry run: the server used to ignore the flag the CLI sends. New verb:
  `inventory.import_csv`.
- `solid update` installs with `--prefer-online`. Right after a release, npm's
  cached package list lacked the new version, so updating to `@latest` failed
  (`ETARGET`) for the first few minutes. The MCP self-update uses the same flag.

## [2.24.10] — 2026-09-27

**`solid docs` points at the public booking routes that exist, and the
published counts are regenerated.**

- `solid docs` listed `GET /api/v1/cms/public/availability` for open appointment
  slots. That route never existed (404). It now lists the host-resolved routes:
  `GET /api/v1/cms/pages/public/booking?host=<site>` (bookable services),
  `GET /api/v1/cms/pages/public/booking/times?host=<site>&service_id=<id>&date=YYYY-MM-DD`
  (open slots) and `POST /api/v1/cms/pages/public/book?host=<site>` (book a slot).
- Counts re-measured by `npm run sync:counts`: 172 top-level commands, 914 verbs.

## [2.24.9] — 2026-09-24

**`solid update` keeps the MCP server current, not just the CLI.**

- Client configs written before 2.24.8 launch a bare `@solidnumber/mcp`, which
  npx serves from its cache forever — updating the CLI never touched it. After
  the CLI step, every Solid# launch in Claude Desktop, Cursor, Windsurf and
  Claude Code (including per-project servers in `~/.claude.json`) that uses the
  bare spec is switched to `@solidnumber/mcp@latest`; only that one argument
  changes. A deliberate version pin is left alone and reported. Unparseable
  files are never written.
- A global npm install of `@solidnumber/mcp` is upgraded when behind.
- Runs even when the CLI is already current.
- `--json` now performs the update and reports it, so an agent can call it;
  `--check` changes nothing, with or without `--json`. Exit 1 if any step fails.

## [2.24.8] — 2026-09-24

**Flags reach the commands they belong to, a missing-scope error tells you the
real fix, and `solid mcp install` writes a key that doesn't expire.**

- `solid inbox --limit 5` — was read as a subcommand named `5`. Fixed, and
  `inbox list --limit` / `inbox email list --limit` now reach the route instead
  of running with the default 20.
- Missing scope — the backend's structured 403 is now `SCOPE_MISSING` with the
  scope it needs, not "check your tier". `solid keys rotate --add-scope <scope>`
  exists now, and rotate creates the new key BEFORE revoking the old one.
- `solid subscriptions list` — sends no filters the route ignores; shows the one
  plan it returns.
- `solid verbs invoke` — uses each verb's HTTP method from the manifest (9 verbs
  drew 405 before).
- `solid ucp consent grant|revoke` and `solid ucp capabilities` — call routes that
  exist; a tenant without UCP gets a plain "not enabled".
- `solid mcp install` — writes an `sk_` key for this company (reused when still
  valid) and `@solidnumber/mcp@latest`, never an expiring login token.
  `solid mcp doctor` names each connection's company and the exact repair command.
- Releases now start the Homebrew and scoop bumps the moment npm serves the
  version, so `install.sh` on a brew or scoop machine gets the new release
  within minutes instead of the next 4-hour cron.

## [2.24.7] — 2026-09-24

**`solid nest <folder>` imports the whole site a designer handed over; `solid mcp
doctor --fix` leaves exactly one Solid# connection; `auth login --token` no longer
drifts back to the previous account.**

- `solid nest <folder>` — a folder used to be sent to the server as if its PATH
  were the site's HTML. It now reads the folder (relative paths kept, text as text,
  images and fonts as binary; hidden, VCS and `node_modules` items skipped and
  listed), imports every page as the site with the links between them kept, and
  builds each one. `--entry <file>` names the home page; `--single` imports only it.
  A folder named like a domain (`showerpros.com`) is still a folder.
- `solid mcp doctor --fix` — removes the local duplicate Solid# connections that
  made "which company is the AI on?" unanswerable, backing each config file up
  first. The claude.ai connector is never touched — it is named as a step for you,
  and the report says plainly when a conflict remains. `--dry-run` shows the plan.
- `solid auth login --token` — the previous account's refresh token and cached
  companies are set aside before the key is verified and restored only if it is
  bad, so a typo never logs you out and a good key never refreshes back into the
  old account.

## [2.24.6] — 2026-09-24

**`solid verbs list` takes the Atlas addresses the backend now uses, and a retired
address tells you where it went.**

Class 5 is curated with three-digit addresses (`530` taking payment, `531`
refunds), and `verbs list` accepted only one or two digits, so a real address was
refused as malformed. It now accepts a class, a noun or a curated address (1–3
digits). An address the backend has retired used to return an empty list, which
reads exactly like "nothing lives here". It now returns the standard error envelope
(`410 address_retired`) with the replacement addresses in `did_you_mean` and a
`fix` you can run; when there are several candidates, `fix` is `solid map`, because
the CLI will not pick one for you. The examples in `verbs`, `map` and `context`
use the three-digit addresses.

## [2.27.0] — 2026-10-04

**`solid apply` grows a memory: a lockfile, three-way drift, recorded pre-images
with rollback, and export — plus five more kinds.**

Every apply that writes now records `<manifest>.lock.json` beside the manifest:
server ids, the managed fields as applied, and a pre-image for every write.
Commit it with the manifest. `solid apply drift <file>` compares manifest, lock
and production and names what moved where — `live_changed` is the one that
matters (someone edited production outside git) and exits 1 for CI.
`solid apply <file> --strict` refuses to write over it. `solid apply rollback
<file>` inverts a recorded run most-recent-first and verifies the result
(ordered, not atomic — it says so). `solid apply export` writes the live tenant
as a manifest. `solid apply history` lists the runs.

New kinds: `kb` (by title), `service` (by title), `brand` (a singleton: one per
company, never pruned), and the two configure-only kinds below.

**`solid apply` reconciles agents and voice lines — configure, never create or
delete.**

Two new kinds. `agent` (keyed by `agent_type`) manages `autonomy_level`,
`is_enabled`, `llm_model_override`, `llm_provider_id` and `voice_enabled`;
`voice_line` (keyed by `phone_number`) manages routing mode, assigned agent,
greeting, voice config, business hours, voicemail, translation and active
state. Neither kind can be created by a manifest and `--prune` skips both: an
agent comes from the registry and a phone number is bought and released only
by the explicit commands that cost money.

The engine learned three things for this: an update can be split across the
endpoints that own each field (only a route with a changed field is called),
a kind can declare the only fields it manages (a write-only field that could
never compare equal is rejected instead of planning as drift forever), and a
read-side field can be renamed on write (`is_active` → `status`). The plan
summary now says `unsupported` rather than `immutable`, since "cannot be
created" is now one of the reasons.

## [2.17.0] — 2026-09-02

**Deals report their own progress, quizzes actually branch, and the advertised
numbers are generated rather than typed.**

`solid deals` reads the deal and reports where it stands — offer and order
milestones, so an agent can answer "what is left on this?" without stitching
three calls together.

Quiz scoring walks the real branching path instead of a flattened list, so a
quiz that forks on an answer is scored the way a respondent actually experienced
it.

The legacy REST seam now closes wherever a verb exists: one vocabulary, one code
path, and no second way to do the same thing that drifts from the first.

`sync-counts` generates every advertised count instead of trusting a human to
walk twelve surfaces. It stamps the CLI's own paired phrasing and **refuses**
what it should not touch — a minimum version like `@2.10+`, a dated changelog
line, and WebMCP's separate measurement — printing each refusal so a clean run
can never hide one. `prepublishOnly` runs it in check mode, so a stale surface
stops a publish instead of shipping a wrong number.

Verb and command discovery is unchanged and still LIVE: the CLI reads
`/api/v1/agent/verbs` at call time, so a platform-side change reaches you without
a release.

## [2.13.1] — 2026-06-15

**`solid whoami` now shows which company + permission level you're bound to.**

`solid whoami` / `solid auth status` add the bound **company name**, **role**,
and **tier** to the human-readable output (was company id only). The same
fields land in `--json` for agents. Best-effort lookups that never block the
status check.

## [2.7.0] — 2026-05-15

**`solid webmcp ...` + `solid ucp ...` — agent transports go cross-runtime.**

Two verb families that surface Solid#'s in-browser MCP (WebMCP, W3C draft by
Microsoft + Google) and Universal Commerce Protocol (UCP, Google + retail
partners) directly from the CLI. Same JSON-LD verb registry on the backend
serves all three transports (stdio MCP via `@solidnumber/mcp`, WebMCP via
`navigator.modelContext` on every Solid# page, UCP via signed RFC 9421
buyer-agent requests). One registry, three transports — the CLI now drives
all three with symmetric command shapes.

### Added — `solid webmcp ...`

- `solid webmcp manifest [--surface public|tenant-site|dashboard|portal|developer]` —
  dump the WebMCP tool catalog for the current tenant (or a specific surface).
  Defaults to dashboard surface; supports `--json` for agent consumption.
- `solid webmcp verb <name>` — inspect one verb: input schema, annotations,
  platform-canonical IRI (`https://api.solidnumber.com/webmcp/tools/{name}`)
  or tenant-scoped IRI for write verbs.
- `solid webmcp test <tool_name> [--input @payload.json] [--confirm]` —
  dry-run a tool against the backend. Write tools require `--confirm`.
- `solid webmcp execute <tool_name> --input '<json>'` — server-side execute
  with auto-generated idempotency key.
- `solid webmcp invocations [--limit N] [--tool <name>] [--status success|error|denied]` —
  recent WebMCP tool invocations for the current tenant.
- `solid webmcp consent {list|grant|revoke}` — manage the 4-rung consent
  ladder (once / session / permanent / deny) for write verbs.

### Added — `solid ucp ...`

- `solid ucp manifest` — dump the tenant's signed UCP profile from
  `/co/{id}/.well-known/ucp`.
- `solid ucp capabilities` — list capabilities exposed by the current tenant
  (signed envelope, RFC 9421 ES256).
- `solid ucp consent {list|grant|revoke}` — manage UCP consent grants for
  buyer-agent access (owner-only; tied to the same 4-rung ladder).

### Why

Three transports for AI agents to drive Solid# — stdio MCP (`@solidnumber/mcp`
for AI editors), WebMCP (`navigator.modelContext` for in-browser agents), UCP
(signed buyer-agent commerce). Before v2.7 you could see the WebMCP/UCP
verbs by reading the registry source; now the CLI introspects them with the
same shape as `solid schema verbs --json`. Symmetric with how `solid mcp ...`
already worked.

### Platform context

- 31 WebMCP verbs across 5 surfaces (public / tenant-site / dashboard /
  portal / developer). Every solidnumber.com page registers the right
  catalog at mount time; tenant subdomains register their own per-company
  catalog.
- Public discovery file: `https://solidnumber.com/.well-known/webmcp.json`.
- Anonymous manifest endpoint:
  `GET /api/v1/webmcp/public/manifest?company_id={id}&surface={public|tenant-site}`.
- Spec: https://webmachinelearning.github.io/webmcp/ (W3C Web ML Community
  Group, authored by Microsoft + Google).
- Docs: https://solidnumber.com/docs/webmcp + https://solidnumber.com/docs/ucp.

---

## [2.6.0] — 2026-05-12

**`solid qchain ...` — Q-Chain substrate verification for external auditors.**

Four verbs that close the "insurance auditor walks in and verifies our
hash chain without trusting us" loop. JSON-first; the export shape is
the contract `/.well-known/qchain.json` publishes so an auditor can
recompute SHA-256 + verify Ed25519 signatures offline.

### Added

- `solid qchain pubkey` — fetch the platform's verification metadata
  (anonymous, no auth). Returns signer_id, Ed25519 public key, hash +
  signature algorithm spec, canonical-row-fields contract.
- `solid qchain export [--since X --until Y]` — pull this tenant's
  full substrate chain in canonical form. JSON always; the auditor
  recomputes the hash + signature locally.
- `solid qchain verify` — server-side chain walk + sig verify. Sanity
  check before the auditor runs their own offline verification.
- `solid qchain audit-key --label "Acme Insurance — 2026 SOC 2"` —
  mint an API key scoped to `audit:substrate:read` only. Hand to the
  auditor; they can hit export/verify/recent/summary and nothing else.

### Why

Phase 4 substrate attestation (Q-Chain hash chain + Ed25519) is the
audit source of truth for every agent action and observed outcome.
Without these CLI verbs, an auditor (or AI agent diagnosing one) had
to either trust the platform's UI or SSH in and run SQL. Now they
call the CLI, get JSON, walk the chain locally.

Spec: `Owners-Manual/75-Qchain/08-EXTERNAL-AUDITOR-FLOW.md`.

## [2.5.0] — 2026-05-12

**`solid tenant ...` — Tenant Activity Gate introspection from the CLI.**

Four new verbs let agents and operators query the platform-level
compute-budget gate that decides whether per-tenant Celery sweeps fire.
JSON-first; reason codes are stable for pattern-matching.

### Added

- `solid tenant level` — your own company's current activity level
  (HOT/WARM/COLD/DORMANT/BLOCKED), reason code, and all signals.
- `solid tenant gate-debug <company_id>` — admin-only full breakdown for
  any tenant.
- `solid tenant active --min warm` — admin-only list of company IDs
  passing a threshold (same set a Celery fan-out would enqueue).
- `solid tenant allowlist` — admin-only snapshot of the owner allowlist
  (hardcoded IDs + `billing_exempt=true` SOLON partners).

### Why

AI agents diagnosing "why didn't last night's sweep run for tenant X?"
needed a deterministic, JSON-first introspection path. Previously they
had to SSH into production and run a Python REPL. Now they can ask the
CLI and pattern-match on `reason`.

Spec: `Owners-Manual/06-Operations/TENANT-ACTIVITY-GATE/`.

## [2.3.2] — 2026-04-29

**`solid ai` no longer prints "Refusing to write tenant data" when
launched outside a tenant directory.**

### Changed

- `commands/ai.ts::refreshContext` now spawns
  `solid context <flag> --if-tenant` instead of `solid context <flag>`.
  When the AI is launched from `$HOME`, the platform monorepo, or any
  directory without `.solid/manifest.json`, the child context refresh
  silently exits 0 and the AI launches with whatever cached files
  exist — instead of printing the loud guard banner followed by
  "Context refresh failed — launching anyway."

### Why

Same root cause as 2.3.1, second code path. `solid auth login` →
`solid ai` from `$HOME` hit the protected_root guard via the child
context refresh and surfaced the wrong-shape error to the user.
Two regression tests in `__tests__/commands/ai-options.test.ts`
lock in the spawnSync args for all three AI kinds (claude, cursor,
codex).

### Migration

None — purely additive. Re-install: `npm i -g @solidnumber/cli` (or
`npm install -g .` from a local checkout).

## [2.3.1] — 2026-04-29

**`--if-tenant` flag — fixes "Refusing to write tenant data" banner
on every `claude` launch outside a tenant directory.**

### Added

- **`solid context --if-tenant`** — hook-mode flag. Silently exits 0
  when the cwd is not a tenant directory (no `.solid/manifest.json`)
  or sits inside a protected root (platform monorepo, `$HOME`,
  `$HOME/.claude`). Mismatched-company manifests still fail loudly
  because silent skip there would let stale/wrong context flow into
  the next session.

- **`tenantManifestForHook(baseDir, companyId)`** in
  `lib/tenant-guard.ts` — lenient guard for hook contexts. Returns
  `null` (silent no-op) for `protected_root` + `missing`, exits 1
  loud for `mismatch`. Six new unit tests lock in the contract.

### Changed

- **SessionStart hook command** registered by `solid install`:
  `solid context --claude --raw` → `solid context --claude --raw --if-tenant`.
- `solid install` migrates older hooks (`--quiet` pre-2.2, plain
  `--raw` from 2.2–2.3.0) to the current command in place.
- `solid doctor env` recognizes the new command as the pass case;
  older variants drift to `warn` with `solid install` as the hint.

### Why

The 2.2–2.3.0 SessionStart hook printed `Refusing to write tenant
data inside the Solid# platform monorepo` (or `…to your home
directory`) every time a user launched Claude Code outside their
tenant repo. The tenant-guard was doing exactly its job — but the
guard's loud banner is for direct invocation (`solid context --claude`),
not background hooks fired in arbitrary cwds. `--if-tenant` is the
right shape for the hook: refresh when there's a tenant to refresh,
silent otherwise.

Real-world trigger: 2026-04-29, Adam launched `claude` from
`~/Desktop/Solid` (the platform monorepo, Role 1 — never gets
tenant writes) and saw the refusal banner stuck to the splash
screen. Confusing UX that would scare any first-time user.

### Migration

Re-run `solid install`. Existing hooks migrate in place. No tenant
data changes.

**Propagation note (per CLAUDE-CONTEXT-CANONICAL-TRUTH § 650):**
Live — purely additive at the CLI layer. Old hook still works (just
noisy in non-tenant cwds); new hook is silent there. Existing
tenants need no re-seed.

## [2.3.0] — 2026-04-29

**New flag: `solid graph --watch-actions` — live tail of tenant graph
mutations as agents fire.** SSE-driven, tenant-scoped via JWT. Pairs
with the new backend endpoint `/api/v1/cli/graph/watch-actions`.

### Added

- **`solid graph --watch-actions`** — opens a Server-Sent Events
  stream and renders each event as a one-line graph diff:

  ```
  [12:34:56] + Contact #42 (Ada Lovelace)        by Sarah (agent)
  [12:34:58] ~ Service #3 (Drain cleaning)       price: 99 → 119
  [12:35:01] + Order #99 (ORD-2026-099)          fired by chain "New lead followup"
  ```

  Symbols: `+` create (green), `~` update (yellow), `-` delete (red),
  `⚡` fire (cyan). Press Ctrl+C to stop.

- **`--watch-pattern <p>`** — narrows the subscription. Examples:
  `order.*`, `contact.*`, `inventory.*`. Default `*` (all events).

- **`graph-watch-render.ts`** — pure renderer (`formatTime`,
  `payloadLabel`, `payloadId`, `classifyEvent`, `renderWatchEvent`)
  with 31 unit tests covering happy + edge paths.

### Why

The second holy-shit moment after auto-flush. An agent fires an MCP
tool; the operator watches the resulting graph diff stream into the
terminal in real time. Every action is an edge; every response
updates a known node by IRI. Sprint:
`Owners-Manual/99-Active-Sprints/SPRINT-JSONLD-GRAPH-MOAT.md` § A+.3b.

## [2.2.3] — 2026-04-27

**Bug fix — `solid completion install` produced an unparseable zsh script.**

### Fixed

- **Apostrophes in command descriptions broke the generated zsh/bash
  completion script.** The generator escaped `'` with `\'`, which is
  valid in fish but invalid inside zsh/bash single-quoted strings (where
  `\` is literal). The `solid ai` description (`...this company's
  context...`) terminated its string early, surfacing as
  `parse error near '>'` on every shell start after `solid completion
  install`. Each shell now uses its own correct quoting:
  - zsh/bash: `'\''` (close, escaped literal, reopen) — POSIX-portable
  - fish: `\'` (fish's actual single-quote escape) — unchanged

### Added

- **`completion.test.ts`** — runs `zsh -n` / `bash -n` against the
  generated scripts to lock the regression. Catches future quoting bugs
  before they ship.

**Action for existing users:** re-run `solid completion install` (or
`solid setup`) after upgrading. Reload the shell.

## [2.2.2] — 2026-04-27

**Hardening release for the magic-link install path.**
No public CLI surface change — every command behaves the same — but
several quiet correctness + security wins for the `--install-token` flow
shipped in 2.2.0/2.2.1.

### Added

- **`SOLID_INSTALL_TOKEN` env var as the preferred input** for
  `solid setup`. argv (`--install-token <token>`) still works, but
  the CLI now warns when used because tokens on argv are visible in
  process listings (`ps -ef`) for the lifetime of the process.
  install.sh already sets the env var; users + automation should
  prefer it directly.
- **`SOLID_INSTALL_TOKEN_TIMEOUT_MS` env override** for the exchange
  call. Production stays at 30s; tests can drop to 200ms. Clamped to
  `[50ms, 120s]` so a misconfigured shell can't disable the safety.
- **3 regression tests** locking the post-2.2.1 fixes (timeout path,
  token-byte leak prevention, anti-leak prefix phrasing).
- **Cross-repo contract test** — fetches the live `install.sh` and
  asserts (a) it references `SOLID_INSTALL_TOKEN`, (b) it uses the
  same prefix the CLI validates. Network-gated via
  `SOLID_RUN_NETWORK_TESTS=1`. Run on a daily cron — when it fails,
  the cross-repo contract has drifted.

### Changed

- The timeout error message now reflects the actual configured timeout
  instead of a hardcoded "30s" string.

## [2.2.1] — 2026-04-27

**Quiet fixes on top of 2.2.0 — no public CLI behavior change.**
Backfilled CHANGELOG entry; the version was published without one.

### Fixed

- **Hash corruption on partial download** — install scripts now use
  `rm -f` + a `downloaded=false` flag + `[ ! -s "$file" ]` guard so
  a half-downloaded tarball can't pass verification.
- **Indefinite hang on unreachable backend** — `solid setup
  --install-token` now uses `AbortSignal.timeout(30_000)` and
  discriminates `TimeoutError` / `AbortError` from generic network
  errors in the failure detail.
- **User-supplied token bytes leaking into stderr** — bad-prefix
  validation no longer echoes the supplied value; the message reads
  `--install-token must start with "ist_" (got something else)`.
- **Workflow re-run safety** — auto-bump CI uses `git checkout -B` +
  `--force-with-lease` so a re-run on the same tag doesn't choke on
  a stale local branch.

### CI

- Added Node 20 + 22 matrix (dropped 18); `npm audit --omit=dev` +
  `audit-ci`; secret-scan; company-isolation grep;
  version-consistency check (`pkg.version === solid --version`);
  tarball install smoke; and a static dep verifier
  (`scripts/verify-runtime-deps.mjs`) catching the v2.1.0 regression
  class.

## [2.2.0] — 2026-04-26

**Phase 3 of `SPRINT-CLI-ONE-COMMAND-ONBOARDING` — magic-link auth.**
A logged-in dashboard user mints a single-use `ist_*` token at
`/dashboard/install-command`, embeds it in their install command,
and the CLI redeems it for real auth in one paste — no browser
dance, no second login.

### Added

- **`solid setup --install-token <ist_*>`** — redeem an install
  token from the dashboard for a real CLI session. Single-use,
  5-minute TTL, scope-bound to the minting user's company. Skips
  the browser auth step entirely.
- **install.sh + install.ps1** forward the `SOLID_INSTALL_TOKEN`
  env var to `solid setup`, enabling one-paste install + auth:
    ```
    curl -fsSL https://solidnumber.com/install.sh | SOLID_INSTALL_TOKEN=ist_xxx sh
    ```
- **Homebrew tap** at `Solidnumber/homebrew-tap` —
  `brew install solidnumber/tap/cli` is live.
- **Scoop bucket** at `Solidnumber/scoop-bucket` —
  `scoop install solidnumber/solid` is live.
- Auto-bump CI workflows in `.github/workflows/` open PRs to
  both registries on every `v*` tag.

### Notes

- Backend ships two new endpoints (`POST /api/v1/auth/install-token`
  and `/install-token/exchange`). Token exchange is CSRF-exempt
  because the token IS the auth — replays return 401 + audit event.
- winget is in the backlog pending a self-contained Windows binary.
  Tracked at `Owners-Manual/98-Backlog/CLI-WINGET-NATIVE-WINDOWS.md`.

## [2.1.1] — 2026-04-26

**Critical fix.** v2.1.0 was published without `lighthouse` declared
as a runtime dependency — `solid audit a11y|perf|mobile <slug>`
would fail with `Cannot find module 'lighthouse'` for every fresh
install. Caught by deploy gate; v2.1.1 ships the dep correctly.

### Fixed

- **`lighthouse@^13.1.0` now declared in `dependencies`** of
  `@solidnumber/cli/package.json` (was only in the parent monorepo's
  `package.json` due to `npm install` running from the wrong cwd).
  Fresh installs of v2.1.1 now have lighthouse available; v2.1.0
  installs need to upgrade.

### Security

- **Added `overrides.minimatch: ^9.0.7`** to force a non-vulnerable
  `minimatch` in the dep tree. lighthouse → @sentry/node → minimatch
  pulled in `9.0.3` which has 3 ReDoS advisories
  (GHSA-3ppc-4f35-3m26, GHSA-7r86-cg39-jmmj, GHSA-23c5-xmqv-rm74).
  `npm audit --omit=dev`: 0 vulnerabilities.

## [2.1.0] — 2026-04-25

**Agents can now see what they ship.** Closes Phase 1 of
SPRINT-CLI-AGENT-CAN-SHIP — the four highest-leverage visible-gap
fixes. The agent's read graph + write graph + visual outcome are now
inspectable from the CLI without reaching for a browser.

### Added

- **`solid render <slug> --png`** — headless screenshot of any page
  or breakpoint. Returns a path the agent can attach to its reasoning.
  Supports named breakpoints (`mobile`, `tablet`, `desktop`, `full`),
  custom `--viewport WxH`, `--full-page`, `--wait <ms>`, multiple
  breakpoints in one call, `--json` output, `--out <dir>` override.
- **`solid render --install`** — one-time Chromium download (~150MB)
  into `~/.solid/chromium/`. Auto-prompted on first `render`/`audit`
  invocation in interactive contexts; non-interactive contexts (CI,
  agents) get a clear "run `solid render --install`" hint or
  auto-install via `SOLID_AUTO_INSTALL=1`.
- **`solid schema blocks --examples`** — canonical example JSON per
  block type. Agents copy/paste; no inferring from the source. Uses
  domain-aware placeholders (headline → marketing copy, image →
  placehold.co, cta_url → /signup, enums → first sane value). Hand-
  written examples in the schema win over synthesized ones.
  `--type <name>` for one block; `--json` for the full
  `{examples, count}` envelope.
- **`solid audit a11y|perf|mobile <slug>`** — Lighthouse-driven page
  quality scoring on top of `solid seo audit`. Supports
  `--threshold <0..100>` (exit 1 if score below — CI-gateable),
  `--keep-raw`, `--json`. Mobile is a form-factor toggle (throttled
  network + viewport). Reuses the same Chromium that powers
  `solid render`.
- **`Owners-Manual/45-Developer-CLI/CUSTOM-MODULES.md`** — canonical
  agent-friendly answer to "what IS a custom module?" File layout,
  lifecycle, where each piece runs, multi-tenancy guarantee, and a
  side-by-side comparison with industry templates so agents stop
  confusing the two.

### Dependencies

- **`puppeteer-core@^24`** — runtime browser automation (~9 MB).
- **`@puppeteer/browsers@^2`** — programmatic Chromium installer.
- **`lighthouse@^13`** — quality auditing.

Total install footprint added: ~30 MB. Chromium itself is downloaded
on first use (~150 MB), not bundled — most CLI users never run
`render`/`audit` and pay zero browser cost.

`npm audit --omit=dev`: 0 vulnerabilities.

### Sprint context

This is **Phase 1** of SPRINT-CLI-AGENT-CAN-SHIP — the subset
shippable in ~3 days as one cohesive release. Phase 2 covers the
heavier items: `solid serve --proxy`, `solid pages diff --visual`,
`solid pages translate`, `solid pages preview --shareable-url`,
integration manifests + OAuth-test + typed clients, app templates +
data model + marketplace publish. Tracked in
`Owners-Manual/98-Backlog/`.

### Verification

- 921/921 tests green (888 → 921, +33 unit + integration tests).
- Lighthouse extract logic, browser install resolution, viewport
  parsing, breakpoint resolution, URL construction, output filename
  generation, block-example synthesis (placeholders, types, enums,
  hand-written precedence) all covered.
- `solid schema blocks --examples --json` smoke-tested in CI.

## [2.0.1] — 2026-04-25

**A+.7 — top-15 command surface smoke coverage.** Catches the most-
common regression class: "user installs the CLI, types
`solid <cmd> --help`, gets a stack trace instead of help text."

### Added

- **23 new smoke tests** in `__tests__/integration/smoke.test.ts`,
  bringing the suite from 12 → 35 tests:
  - `--help` render checks for kb, services, clone, audit, doctor,
    status, schema, mcp, chains, domains, insights, nest, dev, health,
    context, graph, push (each with hand-picked load-bearing tokens)
  - Real-shape tests: `schema verbs --json` parses + has 50+ verbs;
    `graph --offline` exits 1 with no local file; `graph --query`
    without arg is usage error; `--dry-run` + `--queue` global flags
    are parseable; `completion` works for zsh + bash + fish.
- 858/858 tests green (was 835).

### Why this matters for the S-grade goal

Top-20 CLIs are top-20 partly because they don't crash on
first-touch. Every regression class our existing suite caught
(silent failures, exit codes, secret-scanner false positives,
package-lock drift) was a per-incident fix. Smoke coverage is the
preventive layer: every command's help renders without crashing,
verified on every CI run.

### What's still uncovered

- Mocked-backend E2E tests (assert exit code + stdout shape against
  recorded backend responses) — still ~3-5 days of work for full
  top-20 backend coverage.
- The other ~50 commands without test files (most are low-traffic
  or already covered by lib-level unit tests).

## [2.0.0] — 2026-04-25

**v2.0.0 — agent-ready by default.** The structured JSON error
envelopes shipped behind `SOLID_JSON_V2=1` since 1.10.0 are now ON
by default. Every `--json` invocation gets the structured envelope
without ceremony. Closes the v2.0.0 default-flip on the SPRINT-CLI-V2-
AGENT-READY sprint.

### Breaking change

- **Default `--json` shape now ships the structured error envelope.**
  When a `--json` invocation hits an error, stdout receives:

      {
        "error": {
          "code": "NOT_FOUND",
          "status": 404,
          "message": "...",
          "hint": "...",
          "docs_url": "...",
          "scope": "...",
          "feature": "...",
          "upgrade_to": "...",
          "request_id": "..."
        }
      }

  In 1.x this was opt-in via `SOLID_JSON_V2=1`. AI agents and
  scripts that wanted the structured shape had to set the env var.
  In 2.0.0 it's the default — agents work out of the box.

### Backward compatibility

- **Opt-out: `SOLID_LEGACY_ERRORS=1`** restores the 1.x prose-style
  errors for any script that depends on the old shape.
- **`SOLID_JSON_V2=1` is still honored** (it just no longer matters,
  since the default is already on). Scripts that explicitly opt in
  need no changes.
- **List envelope normalization** (the `{items, total, page}` shape
  added in 1.10) is unchanged — already on by default; opt-out via
  `SOLID_LEGACY_LIST_SHAPES=1` still works.

### Why now

The agent-ready features (T1.1 structured errors, T1.2 dry-run
validation, T1.3 schema verbs, T1.4 list envelopes, T1.5 MCP serve,
T1.6 doctor scopes) shipped in 1.10.0 (2026-04-15) but stayed
gated behind `SOLID_JSON_V2=1`. AI agents that didn't know to set
the env var got the legacy shape. Flipping to default-on closes the
"why does the same CLI behave differently for different agents"
gap and is the single biggest functionality grade unlock — it's
what makes the agent-ready sprint actually visible.

### Verification

- 835/835 tests green. The legacy-prose path now requires explicit
  `SOLID_LEGACY_ERRORS=1`; the new default test covers the flipped
  behavior; backward-compat path with `SOLID_JSON_V2=1` still
  yields the structured envelope.

## [1.26.0] — 2026-04-25

**Full SPARQL 1.1 (online).** Closes A+.5b of SPRINT-JSONLD-GRAPH-MOAT.md.
The CLI's offline BGP matcher handles SELECT + multi-pattern joins;
this release adds `--server` to route to the backend's full SPARQL
endpoint for OPTIONAL, FILTER, property paths, UNION, GROUP BY,
ORDER BY, LIMIT.

### Added

- **`solid graph --query <sparql> --server`** — POSTs the query to
  `/api/v1/cli/context/query`. The backend uses rdflib's full SPARQL
  1.1 implementation. Same output shape as the offline matcher
  (`{vars, bindings}`) so the table render works identically.

### Backend

- New endpoint `POST /api/v1/cli/context/query` shipped in
  `solid-backend` 1dc7306. Tenant scope is JWT-derived (cross-tenant
  query is impossible by construction). Response carries both the
  SPARQL 1.1 spec shape (`head.vars` + `results.bindings` with
  type-tagged terms) AND the CLI-friendly flat shape.

### Verification

- 835/835 CLI tests green (1 new flag-parse test).
- 18/18 backend RDF-suite tests green (7 new SPARQL tests covering
  SELECT, OPTIONAL, FILTER, URI classification, empty/invalid query
  rejection, zero-match).

## [1.25.0] — 2026-04-25

**Auto-detect connectivity.** Closes A+.6b of SPRINT-JSONLD-GRAPH-MOAT.md.
The "holy shit" moment: lose wifi mid-mutation, the CLI auto-queues
without erroring; regain wifi, the next successful mutation auto-replays
the entire queue. No flag, no ceremony — it just works.

### Added

- **Auto-queue on network failure.** When a mutation hits
  `ECONNREFUSED` / `ENOTFOUND` / `ECONNABORTED` / `ECONNRESET` /
  `EAI_AGAIN` / "Network Error", the api-client interceptor
  intercepts the failure and writes the mutation to `.solid/queue/`
  (same JSON-LD format as explicit `--queue` mode). User sees:

      [QUEUED — offline] connection failed; mutation saved.
        Replay automatically on the next online command, or run: solid push --flush

  The mutation's success path runs as if the server returned 202.
  Caller code doesn't need to know.

- **Auto-flush on next online mutation.** A successful mutation
  response proves connectivity. The api-client response interceptor
  drains the queue silently in the background. User sees:

      [auto-flush] replayed 4 queued mutations.

  Re-entry is guarded so the replay's own success doesn't trigger
  another flush attempt. Best-effort: a failure on one queued
  mutation leaves it in queue; the rest still get a chance.

### Excluded

- `/auth/login` and `/auth/refresh` are NOT auto-queued — replaying
  them on reconnect would loop or create duplicate sessions.
- Queue mode (`--queue`) supersedes auto-flush: explicitly armed
  offline mode never triggers auto-replay.

### Verification

- `npm test`: 834/834 green (24 unit tests on the queue alone — 18
  for the file format + 6 for auto-flush behavior).
- Re-entry guard: a recursive auto-flush attempt during an in-flight
  flush returns zero-stats instead of double-dispatching. Verified
  by test.
- Tested edge cases: empty queue is a no-op; failed dispatches stay
  in queue for retry; chronological order preserved.

## [1.24.0] — 2026-04-25

**Offline mutation queue.** Closes A+.6 (happy path) of
SPRINT-JSONLD-GRAPH-MOAT.md. Read side was already offline via
`.claude/solid-context.jsonld`; write side now is too. Field agents,
travel, air-gapped demos.

### Added

- **`--queue` global flag** (also `SOLID_OFFLINE_QUEUE=1` env var) —
  arms offline mode. With it on, every mutation (POST/PUT/PATCH/DELETE)
  is written to `.solid/queue/<utc>-<uuid>.jsonld` instead of being
  dispatched. The mutation file is itself a JSON-LD document
  (`@type: solid:QueuedMutation`) so `solid graph` over the queue
  directory can introspect what's pending.
- **`solid push --flush`** — replay every queued mutation in
  chronological order. Idempotency keys travel with each mutation so
  retries are safe. Successful files are deleted; failed files stay
  in queue for the next attempt.
- **`lib/offline-queue.ts`** — pure module: `enqueue`, `readQueue`,
  `deleteQueued`, `queueSize`, plus the mode-toggle plumbing that
  mirrors the dry-run pattern.

### Behavior

- Reads pass through unchanged (the read side already supports offline).
- Queue mode supersedes dry-run: if both armed, queue wins (dry-run
  is fire-and-forget, queue preserves state for replay).
- The api-client interceptor (same layer as `--dry-run`) intercepts
  before any network I/O, so `--queue` works with zero connectivity.
- File names are `<UTC-timestamp>-<UUID>.jsonld` so a directory
  listing IS chronological order.
- `readQueue` skips malformed files with a stderr warning rather
  than failing — one bad file shouldn't block the rest from
  replaying.

### What's NOT shipped (deferred to A+.6b)

- **Conflict resolution.** If the queued mutation conflicts with
  current server state on replay (e.g., the resource was deleted
  while you were offline), v1 surfaces the backend's error and
  preserves the queue file. v1.1 will add a `solid:conflictsWith`
  IRI in the response and an interactive resolver.
- **Idempotency-Key header send.** Each queue file has an
  idempotencyKey field; v1 doesn't yet thread it as an HTTP header
  through `apiClient.{post,put,patch,delete}` because per-call
  headers aren't in the v1 wrapper signature. The key still serves
  as the de-dup token in the file format for client-side
  deduplication.
- **Auto-detect connectivity.** v1 requires explicit `--queue`. v1.1
  could fall back to the queue when an axios `ECONNREFUSED` /
  network error fires.

### Verification

- `npm test`: 828/828 green (18 unit + 3 integration tests).
- File format is a valid JSON-LD document (verified via the
  `solid graph --offline` walker on a hand-placed queue dir).

## [1.23.0] — 2026-04-25

**SPARQL BGP query.** Closes A+.5 of SPRINT-JSONLD-GRAPH-MOAT.md (offline
half) — answer "show me every Service provided by companies on builder
tier" as a graph query, not an array join.

### Added

- **`solid graph --query <sparql>`** — minimal SPARQL Basic Graph Pattern
  engine, runs in-process against the loaded graph. Works offline (the
  bundled `.claude/solid-context.jsonld`) and remote (auto-fetches via
  the existing `loadDocument` path). Output: a table by default,
  `--json` emits the structured `{vars, bindings}` shape (SPARQL 1.1
  results spec).
- **`lib/sparql-bgp.ts`** — pure functions:
  - `parseQuery(text)` → typed AST with PREFIX expansion
  - `materializeTriples(doc)` → flat (s, p, o) triples
  - `runQuery(query, doc)` → de-duplicated bindings
  - `query(text, doc)` → convenience parse-and-run

### Supported

- `SELECT ?var ?var WHERE { ?s ?p ?o . ?s2 ?p2 ?o2 . }`
- `SELECT *` (binds every variable in WHERE)
- `PREFIX foo: <http://...>` plus always-on `schema:`, `solid:`, `rdf:`
- `a` shorthand for `rdf:type`
- IRI terms, prefixed names, string literals (`"..."`), numeric literals
- Multi-pattern joins (variable bindings carry forward)
- List-valued JSON-LD predicates expand to multiple matches
- Triple terminator `.` properly handled inside `<...>` IRIs and quoted
  literals
- Result rows de-duplicated (DISTINCT-by-default for projection)

### Not supported (use the RDF export + a real SPARQL engine)

- `OPTIONAL { ... }`
- `FILTER (...)`
- Property paths (`?s schema:knows+ ?o`)
- `UNION` / `MINUS`
- `GROUP BY` / `ORDER BY` / `LIMIT` (pipe through `head` / `sort`)
- Named graphs / `GRAPH ?g { ... }`

For those: `solid graph --dump nquads | apache-jena-fuseki tdbloader2`
and run full SPARQL there.

### Verification

- `npm test`: 807/807 green (18 unit + 4 integration tests).
- 10 canned queries from the spec all green: tier holders, services
  by category, agents handling a category, webhooks firing chains,
  type counts, services by provider, KB by category, chained joins,
  predicate-counts, zero-match.
- Plus join-semantics (var bound twice must agree), DISTINCT
  projection, list-valued predicates, and parser sanity.

## [1.22.0] — 2026-04-25

**Graph diff.** Closes A+.4 of SPRINT-JSONLD-GRAPH-MOAT.md — answer
"what changed in my tenant since X" structurally, not by log-grepping.

### Added

- **`solid graph --diff <baseline>`** — load a baseline `.jsonld` file,
  compare against the currently loaded graph (offline file or remote
  fetch), report added / removed / modified nodes with per-predicate
  operations in JSON-Patch style. Pretty-prints by default; `--json`
  emits the structured report.
- **Exit code is the diff signal.** 0 if graphs are identical, 1 if
  any change. Lets you gate CI on graph stability:
  `solid graph --diff baseline.jsonld --offline || echo "tenant drifted"`.
- **`lib/graph-diff.ts`** — pure function `diff(before, after)` so
  consumers (eventually `solid graph --since 2d`) can reuse the
  primitive.

### Behavior

- Identity is `@id`. Anonymous nodes (no `@id`) are skipped — diffing
  them produces phantom add+remove churn that's never useful.
- `@type` array order is normalized — reordering a node's types is
  not a modification.
- Edge changes appear as predicate changes on the source node (every
  JSON-LD edge is a predicate value), not as separate edge entries.
- Stable output ordering: nodes sorted by `@id`, predicates sorted
  alphabetically. Deterministic for snapshots and CI gates.

### Verification

- `npm test`: 785/785 green (11 lib + 3 integration tests).
- 8 acceptance scenarios from the spec all green: zero-diff,
  add/remove × node + edge, modify (rename, predicate add, predicate
  remove), plus tenant-isolation and @type-reorder invariants.

## [1.21.0] — 2026-04-25

**RDF export.** Closes A+.2 of SPRINT-JSONLD-GRAPH-MOAT.md — the
tenant graph is now ingestable into any RDF store (Neo4j, Fuseki,
Blazegraph, GraphDB, Neptune) without going through JSON-LD.

### Added

- **`solid graph --dump nquads`** — converts the loaded JSON-LD context
  to N-Quads and prints to stdout. Pipe to a file, a graph store
  ingester, or `rdfox load` / `tdbloader`. Works **offline** (uses
  the local `.claude/solid-context.jsonld` and the bundled `jsonld`
  npm lib) so AI agents bound to a tenant dir can dump without
  network.
- **`solid graph --dump turtle`** — same idea, Turtle format.
  Currently requires the backend (it fetches `?format=turtle` from
  `/api/v1/cli/context`); offline turtle errors with a hint pointing
  to nquads. Adding offline turtle is a future patch — N-Quads is
  the canonical lossless format every RDF store accepts, so this
  doesn't block any real workflow.

### Dependencies

- **Added `jsonld@^9.0.0`** as a runtime dep (~2 MB unpacked). This
  is the canonical JSON-LD reference implementation; we use its
  `toRDF()` for offline conversion. `npm audit --omit=dev`: 0 vulns.

### Verification

- `npm test`: 771/771 green (5 new in `graph-dump.test.ts`).
- `tsc --noEmit`: clean.
- Round-trip verified: every IRI from a fixture JSON-LD doc survives
  `--dump nquads` as either subject or object position.

## [1.20.1] — 2026-04-25

**License reconciliation.** Closes Phase 0.3 of the AI Stack
Sovereignty sprint — three drifted spellings of the same license,
one of them ("MIT" in the README footer) actively wrong.

### Fixed

- **`package.json` license: `BSL-1.1` → `BUSL-1.1`** — the SPDX
  license list standardized "Business Source License 1.1" to
  identifier `BUSL-1.1` in 2023. The non-standard `BSL-1.1` rendered
  as "Custom" on npm and broke GitHub's license detection. Now
  recognized correctly by tooling (npm, FOSSA, Snyk, GitHub).
- **README footer: `## License\n\nMIT` → BSL-1.1 with plain-English
  summary.** The footer was outright wrong (claimed MIT) while
  `package.json` and `LICENSE` both correctly said BSL-1.1. The new
  section names what's permitted (read source, build on the SDK,
  run for your own business, ship internal tools), what's not
  (competing commercial CLI for AI-powered business infrastructure),
  and the 2030-04-14 conversion to Apache 2.0.

The `LICENSE` file (full BSL-1.1 text + additional use grant) was
already correct; this patch only fixes the references.

### Verification

- `npm test`: 766/766 green.
- `npm view @solidnumber/cli@1.20.1 license` will return `BUSL-1.1`
  after publish.

## [1.20.0] — 2026-04-25

**CI green patch.** Closes Phase 0.2 of the AI Stack Sovereignty
sprint — five red CI runs in a row, two distinct root causes.

### Breaking

- **Drop Node.js 18 support.** Node 18 reached EOL on 2025-04-30 and
  several runtime deps (notably `inquirer@9`, ESM-only) no longer
  load via CommonJS `require()` on Node 18, producing
  `ERR_REQUIRE_ESM` on every command. Minimum is now Node 20.
  `engines.node` updated to `>=20.0.0`. Users on Node 18 should
  upgrade to Node 20 LTS or 22 LTS.

### Fixed

- **CI matrix: Node 18 dropped, kept 20 + 22.** Was failing
  `test (18)` because of the ESM/CJS interop break described above.
- **CI security job: `npm audit --omit=dev`.** Was failing on the
  `@typescript-eslint/*` dev-only advisory chain — vulns shielded
  from user installs since dev deps don't ship to npm. Now matches
  the `audit:prod` script in `prepublishOnly`. Same flag passed to
  `audit-ci` (`--skip-dev`).

### Verification

- 766/766 tests green locally.
- `npm audit --omit=dev`: 0 vulns.
- CI matrix builds + tests on Node 20 and 22.

## [1.19.5] — 2026-04-24

**Truth-in-advertising patch.** Closes Phase 0.9 of the AI Stack
Sovereignty sprint — the README banner numbers were stale and
undercounting the actual CLI surface by ~3×.

### Fixed

- **README banner now matches the program registry.** Was: "86
  top-level commands, 200+ subcommands". Reality: 96 top-level,
  595 subcommands. Updated to "96 top-level commands, 500+
  subcommands".

### Added

- **`marketing-numbers-drift.test.ts`** — runs `dist/index.js schema
  verbs --json` against the built CLI and asserts the README banner
  is in sync with the registry. Top-level number must match exactly;
  subcommand count must be `≤ actual && ≥ floor(actual/100)*100`.
  Drift now fails CI before publish.

### Verification

- `npm test`: 766/766 green (two new tests).
- README banner now matches `solid schema verbs --json` output.

## [1.19.4] — 2026-04-24

**Honesty patch.** Closes Phases 0.6 and 0.10 of the AI Stack
Sovereignty sprint — eliminates the last placeholder assertion in the
critical-security test file and brings dev dep versions current.

### Fixed

- **`company-isolation.test.ts` no longer contains `expect(true).toBe(true)`**
  (Phase 0.6) — the placeholder for "company switch requires a new
  JWT" is replaced with two real source-level contract assertions:
  one verifying that `commands/switch.ts` writes BOTH new tokens
  AND `companyId` back to config, and one verifying that the
  `companySwitch` API method's return type still includes
  `access_token` and `refresh_token`. A future refactor that breaks
  the new-JWT contract (e.g., dropping refresh_token, or only
  changing `X-Company-ID` while keeping the old JWT) will fail this
  test instead of silently regressing.

### Changed

- **`@types/node` 20.19.33 → 20.19.39, `ts-jest` 29.4.6 → 29.4.9**
  (Phase 0.10) — within-semver dev dep updates. Major-version
  bumps for `chalk` / `ora` / `inquirer` / `commander` / `eslint` /
  `jest` / `typescript` are deferred to a dedicated migration sprint
  (ESM-only conversions and breaking API changes; not safe in a
  hygiene patch).

### Verification

- `npm test`: 764/764 green (one new test added in 0.6).
- `npm audit --omit=dev`: 0 vulns.
- `tsc --noEmit`: clean.

## [1.19.3] — 2026-04-24

**Hygiene batch.** Closes Phases 0.5, 0.7, 0.8, and 0.12 of the AI Stack
Sovereignty sprint — four small but load-bearing gaps that an AI
agent calling the CLI from a script would have hit silently.

### Added

- **`solid kb search <query>`** (Phase 0.5) — first-class subcommand
  for the company-scoped full-text + semantic KB search. Was reachable
  before only via `solid kb list -q`, which is a different code path
  (title `ILIKE` filter, not the embedding-aware `/api/v1/kb/search`).
  Supports `--limit`, `--offset`, and `--json`. Exits non-zero on
  failure.
- **Recursive unknown-command handler** (Phase 0.7) — `solid kb xyzzy`
  and every other typo at any subcommand level now exits 1 with a
  Levenshtein-suggested correction. Previously, only top-level typos
  exited 1; any subcommand typo silently exited 0, which broke
  pipelines that rely on exit codes to detect mistakes.

### Changed

- **`__solid_dry_run` config flags now have a typed home** (Phase 0.12) —
  introduced `ExtendedAxiosRequestConfig`, `ExtendedAxiosError`, and
  `ExtendedRequestConfig` interfaces in `lib/api-client.ts`. Removed
  the 7 `as any` casts that were threading these flags through axios's
  typed config. The flags' lifecycle is now self-documenting in the
  type system instead of a parade of escape hatches.

### Removed

- **Source maps no longer ship to npm** (Phase 0.8) — added `*.js.map`
  and `*.d.ts.map` to `.npmignore`. They exposed original source paths
  to anyone who unpacked the tarball and added ~200 KB of dead weight
  to every install. Stack traces in production CLI usage are
  unaffected (they reference compiled paths).

### Verification

- `npm test`: 763/763 green.
- `tsc --noEmit`: clean.
- Tarball size shrinks; install size for 1M+ AI-agent installs drops
  proportionally.

## [1.19.2] — 2026-04-24

**Correctness patch.** Closes Phase 0.4 of the AI Stack Sovereignty
sprint — the silent-failure bug that broke the scripting contract.

### Fixed

- **109 silent-failure sites across 26 command files** — every catch
  block whose only error handling was `console.error(handleApiError(e).message)`
  (no `process.exit(1)`) now exits non-zero. Pipelines that depended
  on the documented `solid <verb> && next-step` contract no longer
  paper over backend failures.
  Files touched: `accounting`, `analytics`, `audit`, `billing`, `crm`,
  `dashboard`, `demo`, `dev`, `domains`, `export`, `inventory`,
  `llms`, `logs`, `notifications`, `pages`, `payment`, `sandbox`,
  `schedule`, `seo`, `services`, `status`, `storage`, `support`,
  `test`, `webhooks`, plus a JSDoc comment fix in `command-kit.ts`.
- **Cleanup-before-exit preserved** in three catch blocks where
  follow-up code matters — `demo.ts` (state restoration after a
  failed company switch), `demo.ts` delete (helpful CLI hint about
  demo-company-only deletion), `test.ts` (loop continues counting
  failures and exits at end based on aggregate, not on first failure).
- **Redundant `return` after `process.exit`** removed in `webhooks.ts`
  (exit is `never`-typed; return is unreachable).

### Verification

- `npm test`: 763/763 green.
- `npm audit --omit=dev`: 0 vulns (carried from v1.19.1).
- `tsc --noEmit`: clean.
- Audit script (verifies no exit-before-cleanup-code patterns left):
  pass.

## [1.19.1] — 2026-04-24

**Security patch.** Closes the production CVEs that shipped in v1.19.0.
A third-party audit on 2026-04-24 caught that the published tarball
contained a vulnerable `axios@1.13.5` (NO_PROXY → SSRF; header
injection → cloud-metadata exfil) plus a transitively vulnerable
`handlebars@4.7.8` (critical) and minor regressions in
`flatted` / `minimatch` / `picomatch`.

### Security

- **`axios` 1.13.5 → 1.15.2** —
  closes [GHSA-3p68-rc4w-qgx5](https://github.com/advisories/GHSA-3p68-rc4w-qgx5)
  (NO_PROXY bypass → SSRF) and
  [GHSA-fvcv-3m26-pcqx](https://github.com/advisories/GHSA-fvcv-3m26-pcqx)
  (header injection → cloud-metadata exfiltration). `follow-redirects`
  also bumped to a non-vulnerable version
  ([GHSA-r4q5-vmmm-2653](https://github.com/advisories/GHSA-r4q5-vmmm-2653) —
  auth-header leak on cross-domain redirects).
- **`handlebars` 4.7.8 → 4.7.9** — closes the
  critical-severity advisory chain (transitive via `ts-jest`; not
  reachable from runtime, but still patched).
- **`flatted`, `minimatch`, `picomatch`** bumped to non-vulnerable
  versions in lockfile.

### Changed

- **`prepublishOnly` adds `npm run audit:prod`** —
  `npm publish` now refuses if the production dependency tree
  (`npm audit --omit=dev --audit-level=high`) has any high or critical
  vulnerabilities. The local publish flow now catches what CI catches.
  Closes the gap that let v1.16.2 / v1.17.0 / v1.18.0 / v1.19.0 ship
  through a failing security job.
- New script `audit:prod` for production-only audit (devDeps excluded
  from the gate so eslint / typescript / jest churn doesn't block
  releases that are clean for end users).

### Verification

- `npm audit --omit=dev`: **0 vulnerabilities** in the production tree.
- `npm test`: 763/763 green.
- `npm pack --dry-run`: tarball builds cleanly.

### Outstanding (deferred — won't block users)

- 6 high-severity advisories remain in the `@typescript-eslint`
  devDependency family (require a major version bump from v6/v7 to
  v8+, which needs a separate PR to verify the eslint config still
  builds). These are devDeps only — they don't ship in the published
  tarball, so end users are unaffected.

## [1.16.1] — 2026-04-23

Gap-closure patch following the 1.16.0 tenant-guard ship. Tightens the
same invariant in the one write-path command that was missed.

### Added

- **`refuseProtectedRoot(baseDir)`** in `lib/tenant-guard.ts` — home-dir-
  only refusal helper for commands that CREATE the manifest and therefore
  can't call `requireTenantManifest` yet. Exits 1 if `baseDir` resolves
  to `$HOME` or `$HOME/.claude/`. Shares `isProtectedRoot` with the full
  guard so there's one source of truth.
- **`isProtectedRoot`** now exported (was previously private).

### Changed

- **`solid pull`** now calls `refuseProtectedRoot(baseDir)` before writing.
  Prevents scaffolding a tenant project (pages/, kb/, .solid/manifest.json)
  into the home directory, closing the symmetric gap to 1.16.0's `context`
  and `push` coverage.
- **`pull.ts`** now imports `PullManifest` from `lib/tenant-guard.ts`
  instead of keeping its own inline duplicate. `push.ts` + `pull.ts` +
  `context.ts` all share one canonical type.

### Tests

- 4 new cases in `__tests__/lib/tenant-guard.test.ts` covering
  `refuseProtectedRoot` and `isProtectedRoot`.
- Suite: 709 / 709 passing.

## [1.16.0] — 2026-04-23

Tenant context boundary guard. Closes a multi-tenant hygiene bug where
`solid context --claude` would write tenant-scoped data to any directory
the user happened to be in, including the platform monorepo and
`$HOME/.claude/` (which is loaded by every Claude Code session on the
machine).

### Added

- **`lib/tenant-guard.ts`** — new shared guard module exporting
  `requireTenantManifest(baseDir, companyId)` and the pure testable variant
  `checkTenantManifest(...)`. Enforces three rules:
  1. `$HOME` and `$HOME/.claude/` are never writeable (hard refusal, even
     if a manifest somehow existed there).
  2. `<cwd>/.solid/manifest.json` must exist.
  3. `manifest.company_id` must equal the active session's `company_id`.
- **`PullManifest` interface** — exported from `lib/tenant-guard.ts` as the
  canonical type. `push.ts` now imports it from there instead of keeping
  its own copy.
- Tests: `__tests__/lib/tenant-guard.test.ts`, `__tests__/commands/context.test.ts`.

### Changed

- **`solid context --claude / --cursor / --codex / --save / --watch`** now
  calls `requireTenantManifest` before writing. Unbound directories exit 1
  with a friendly error instead of silently contaminating the filesystem.
  Read-only paths (`--summary`, `--tools-only`, `--section`, `--json` to
  stdout) are unchanged and remain usable in any directory.
- **`solid push`** refactored to use the shared guard (previously had an
  inline duplicate check). Behavior equivalent; the extraction is proven
  by reuse.

### Docs

- New canonical-truth doc:
  `Owners-Manual/03-AI-Systems/CLAUDE-CONTEXT-CANONICAL-TRUTH.md`
  consolidating the previously-dispersed Claude context architecture
  (three roles of CLAUDE.md, four flows-down channels, write model,
  refresh model, multi-tenant invariants).
- Platform `CLAUDE.md` now references the canonical-truth doc as Rule 4b.

### Fixed

- `solid context --claude` no longer writes into `$HOME`, the platform
  monorepo, or any directory whose bound `company_id` differs from the
  active session.

## [1.10.0] — 2026-04-19

Sprint 1 — CLI v2 Agent-Ready. Six agent-quality-of-life upgrades ship
in this release, all behind opt-in env flags so existing callers are
unaffected until v2.0 flips defaults.

### Added
- **Structured JSON errors (T1.1)** — Enable with `SOLID_JSON_V2=1`.
  Under `--json + V2`, errors emit `{error:{code,status,message,scope?,
  feature?,upgrade_to?,hint?,request_id?}}` to stdout instead of prose
  to stderr. Closed `ErrorCode` vocabulary (12 codes): AUTH_REQUIRED,
  FORBIDDEN, FEATURE_GATED, SCOPE_MISSING, NOT_FOUND, VALIDATION_FAILED,
  CONFLICT, RATE_LIMITED, SERVER_ERROR, NETWORK_ERROR, TIMEOUT,
  DRY_RUN_BLOCKED. Honors backend-supplied envelope shapes.
- **Dry-run existence verification (T1.2)** — Mutations with `--dry-run`
  now GET the resource URL first. If it 404s, the CLI surfaces
  NOT_FOUND instead of synthetic success. Closes the `solid pages
  update 99999 --dry-run` false-success lie. Skips for POST/collection
  and action endpoints where existence can't be probed.
- **`solid schema verbs` (T1.3)** — Full CLI verb manifest for agent
  discovery. Walks the Commander tree, emits `{verb, path, description,
  options, args, subcommands, is_leaf}` per node. `--json` for machine
  consumption; `--include-hidden` surfaces normally-hidden verbs.
- **Unified list envelopes (T1.4)** — Every list response now carries
  `.items` + `.total / .page / .has_more` regardless of whether the
  backend returned `pages`, `results`, `leads`, `logs`, `api_keys`, etc.
  Original keys preserved — no breakage. Opt out with
  `SOLID_LEGACY_LIST_SHAPES=1` (removes in next minor).
- **`solid mcp install|serve|tools` (T1.5)** — Install Solid# into
  Claude Desktop / Cursor / Windsurf with one command; spawn the MCP
  server; list tools from the backend manifest. Auto-detects per-OS
  config paths, non-destructive merge preserves other MCP servers.
- **`solid doctor scopes` (T1.6)** — Catches the silent-failure case
  where a tenant enables a feature after an API key was issued and the
  key lacks the implied scopes. Reports missing scopes + one-line
  rotation hint. Uses the same feature→scope map as the backend
  (services/scope_expansion.py).

### Changed
- `ApiError` now carries optional `code / hint / docs_url / scope /
  feature / upgrade_to / request_id`. Legacy string `message` still
  printed unchanged for humans.
- Request interceptor issues a verify GET before short-circuiting
  resource-targeted PATCH/PUT/DELETE under `--dry-run`.
- Response interceptor non-destructively aliases list arrays to
  `.items` — consumers that used to branch on `d.pages || d.items ||
  d.results` can simplify to `d.items`.

### Internal
- `CLI_VERSION` now exported from `src/lib/api-client.ts` so other
  modules don't re-read `package.json`.
- New pure libraries: `error-codes`, `verb-manifest`, `list-envelope`,
  `mcp-client-config`, `scope-diagnostic`, `program-registry`. Each
  ships with a dedicated unit-test suite.
- Full suite grew from **486 → 642 tests** (+156 new Sprint 1 cases).
  TypeScript + build clean.

### Rollout (T1.7 two-step)
- `1.10.0`: every new behavior is opt-in via env var. Old `--json`
  callers see exactly what they see today.
- `2.0.0` (after soak, TBD): `SOLID_JSON_V2` defaults to on.
  `SOLID_LEGACY_LIST_SHAPES=1` preserves old envelope keys for one
  more minor before final removal.

---

## [1.7.3] — 2026-04-15

### Added
- `solid demo create plumber "Joe's" --expires 72h` — live demo with AI for sales meetings
- `solid demo convert <id> --tier starter` — convert demo to paid via checkout link
- `solid sandbox fork` — server-side sandbox (isolated copy via backend API)
- `solid sandbox preview` — shareable preview URL for client approval
- `solid sandbox promote` — push sandbox to production
- `solid sandbox exit` — discard sandbox
- `solid brand set --logo --domain --colors --email-from` — full white-label from CLI
- `solid init my-app --type marketplace` — scaffold apps on Solid# (4 templates: basic, marketplace, saas, agency-dashboard)
- `solid payment analytics` — payment volume, interchange savings, chargebacks
- `solid payment connect stripe --account acct_123` — connect payment processor
- `solid payment terminal --amount 49.99` — POS from the CLI
- Tab completion for all new commands

### Fixed
- Inventory endpoints: corrected to /api/v1/Inventory/list, /get, /create, /adjust
- Audit endpoint: /api/v1/audit/log → /api/v1/security/audit/logs
- Token auto-refresh: isLoggedIn() no longer rejects expired tokens (interceptor handles refresh)
- .npmignore: dist/__tests__/ excluded from npm package

## [1.7.2] — 2026-04-14

### Added
- `solid dashboard` — cross-company overview for agencies (revenue, agents, health)
- `solid api list/docs/call` — API explorer from the CLI (13 sections, 70+ endpoints)
- `solid proposal "Business" --template plumber` — branded client proposals with tier pricing
- `solid webhooks listen` — forward production webhooks to localhost for development
- `solid webhooks test <event>` — send test webhook events to local server
- `solid status --all` — quick view of all companies for agencies
- `solid open --portal / --api-docs / --sdk / --webhooks` — open developer docs in browser
- Developer portal, API docs, and SDK links in help output

### Fixed
- Refresh interceptor no longer nukes session on 401 (was wiping tokens on network blips)
- Banner only shows on top-level `--help`, not subcommand help
- Health `--full` hits correct endpoint `/api/v1/health`
- 9 CLI bugs from QA audit (inbox, auth, services, SEO, flows, completion, analytics)
- Chalk v5 → v4 for Node 18 compatibility
- Version banner reads from package.json instead of hardcoded v1.0.0

### Changed
- License changed from MIT to BSL-1.1
- `@anthropic-ai/sdk` moved to optionalDependencies
- Dead `keytar` dependency removed
- Platform docs `llms.txt` updated (v1.4.6 → v1.7.2, 47 → 62 commands)

## [1.7.1] — 2026-04-14

### Fixed
- Banner version was hardcoded as v1.0.0 — now reads from package.json
- Login used `expires_at` (undefined) instead of `expires_in` (seconds) from backend
- Chalk v5 ESM-only — pinned to v4 for Node 18 compatibility
- CI secrets scanner false positive on example `sk_live_...` text
- 9 CLI bugs from QA audit:
  - Inbox crash on non-array API responses
  - `auth status` double-nested user object from `/me` endpoint
  - Services list hitting wrong endpoint (`/cms/public/services` → `/services/catalog`)
  - SEO audit sending empty body without `--url`
  - `health --full` hitting admin-gated endpoint — now uses `/api/v1/health`
  - Flows showing cryptic error instead of explaining CLI API key requirement
  - 14 commands missing from tab completion
  - Analytics dashboard showing blank instead of "no data" message
  - Health subcommand recursion removed — flags-only interface

## [1.7.0] — 2026-04-12

### Added
- Sandbox Engine CLI — 10 new `solid dev` commands for isolated development
- `solid logs` and `solid test` commands
- `solid serve --preview` and `solid migrate --replace` flags
- Services create/delete commands
- 154 tests passing (up from 98)

## [1.6.5] — 2026-04-10

### Fixed
- Replace `solid dev` stubs with redirects to real commands

## [1.6.4] — 2026-04-09

### Fixed
- Build and packaging improvements

## [1.6.3] — 2026-04-08

### Fixed
- Build and packaging improvements

## [1.6.1] — 2026-04-06

### Added
- Full type safety — zero `any` casts across all 47 commands
- 98 tests passing with CI/CD pipeline

### Fixed
- Live reload, npmignore, zero remaining gaps

## [1.6.0] — 2026-04-04

### Added
- AI-powered import command (`solid import mockup.html`)
- 7 new commands: import, sandbox, watch, dedicated droplets
- Agency CMS workflow — full content management for client companies
- CI/CD pipeline with company isolation security tests
- 98 tests across 9 suites

### Fixed
- Removed all `as any` casts from api-client.ts

## [1.5.0] — 2026-03-28

### Added
- `solid open`, `solid diff`, `solid serve` commands
- CLI testing + deploy safety system
- Push auto-snapshot with comprehensive unit tests
- History, deploy, migrate, rollback commands with tests and docs

## [1.4.6] — 2026-03-20

### Fixed
- Close CLI gaps — billing endpoints, domains, page generate, site regenerate
- Synced llms.txt with platform

## [1.4.5] — 2026-03-18

### Added
- `solid billing checkout-link` and `solid billing invoice` commands

## [1.4.4] — 2026-03-16

### Added
- `solid site` commands + expanded `solid pages`
- Site management and page delete API methods

## [1.4.3] — 2026-03-14

### Added
- Billing, audit, notifications, domains commands

## [1.4.2] — 2026-03-12

### Added
- Accounting, webhooks, support, export commands

## [1.4.1] — 2026-03-10

### Added
- Analytics, SEO, insights, llms commands

## [1.4.0] — 2026-03-08

### Added
- `solid context` — AI context package generation (CLAUDE.md, Cursor rules)
- Watch mode for context regeneration
- `solid payment` — Level 3 interchange CLI commands

## [1.3.1] — 2026-03-05

### Added
- `solid design` command for AI-generated UI

## [1.3.0] — 2026-03-02

### Added
- `solid explore` — Platform Intelligence Console with zero-setup API proxy
- CRM, voice, inbox, schedule, reports, inventory, blog commands
- Commerce flows, brand, widgets, ant farm commands
- Agent consciousness commands — soul, reflect, emotions, spiral, missions
- `solid connect` — import from Figma, Slack, Notion, CSV, WordPress, GitHub

### Fixed
- ASCII `#` character redesigned (looked like `4`)
- Removed `--password` and `--token` CLI flags to prevent credential exposure

### Security
- Config file permissions set to 0600

## [1.2.0] — 2026-02-20

### Added
- Multi-company commands + API key auth
- Complete CLI with 16 commands, branded UI, AI training, clone templates

## [1.0.0] — 2026-02-15

### Added
- Initial release — tenant-scoped business management CLI
- Auth, status, KB, pages, pull/push, clone with 52 industry templates
