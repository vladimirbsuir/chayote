# 09 — Architecture Decision Log

**Status:** Active. Last updated 2026-11-28.

Format: context → decision → alternatives rejected with reasons → consequences. An ADR is superseded by a new entry, never edited in place, except to correct a factual error.

Status values: **Accepted** · **Superseded by ADR-NNN** · **Reversed**

| ADR | Subject | Status |
|-----|---------|--------|
| 001 | Application shell: Tauri 2 | Accepted |
| 002 | Document format: ProseMirror JSON | Accepted |
| 003 | Data access: `rusqlite` behind repository traits | Accepted |
| 004 | Search: FTS5 locally, `tsvector` remotely | Superseded (local-only search) |
| 005 | Sync direction: Supabase / Postgres | Accepted |
| 006 | Layout: two panes desktop, single pane mobile | Accepted |
| 007 | v1 feature set | Accepted |
| 008 | Styling: Tailwind v4 with CSS custom properties | Accepted |
| 009 | Native window decorations in v1 | Accepted |
| 010 | The nine sync-readiness rules | Accepted |
| 011 | Pinning replaces favourites; no manual note ordering | Accepted |
| 012 | Product name: Chayote, MIT licence | Accepted |
| 013 | A clickable HTML prototype precedes M0 | Accepted |
| 014 | First launch creates no folders or tags | Accepted |
| 015 | Icons are Lucide vectors; emoji are banned from the UI | Accepted |
| 016 | The prototype is a permanent visual reference, not a disposable mockup | Accepted |
| 017 | README.md is the agent onboarding document | Superseded by ADR-022 |
| 018 | The frontend runs without Tauri, so the UI is testable in a browser | Accepted |
| 019 | The accent is per-theme; custom accents are used verbatim | Accepted |
| 020 | The Android back button is handled in Kotlin, and window insets in CSS | Accepted |
| 021 | Tags stay listed at a zero count; the sidebar creates them | Accepted |
| 022 | AGENTS.md is the agent onboarding document; work lands via pull request | Accepted |
| 023 | The note title is a field of its own; the editor's leading line is not it | Amended by ADR-026 |
| 024 | Releases are GitHub Releases, and the app updates itself on desktop only | Superseded in part by ADR-025 |
| 025 | Android keeps the Tauri updater's check and download, and supplies its own install | Accepted |
| 026 | The title is only what was typed in the title field | Accepted |
| 027 | Sync merges the fields each device touched; the server's copy wins a tag-name or folder-cycle clash | Accepted |
| 028 | The trash empties whether or not the note ever synced | Accepted |
| 029 | One desktop instance, and a startup failure that says why | Accepted |
| 030 | The app creates and upgrades the server schema itself | Accepted |
| 031 | A green push to `main` with a new version releases itself | Accepted |
| 032 | A release stays a draft until every platform is in `latest.json` | Accepted |
| 033 | Updater failures say which side failed | Accepted |
| 034 | New note on Android is a floating button at the bottom right | Accepted |

---

## ADR-034 - New note on Android is a floating button at the bottom right

**Status:** Accepted · **Date:** 2026-11-28 · **Changes:** `05-ui-ux.md` §2.4, §3.3, §4, §9

**Context.** The Android list put New note in the top-right corner of its bar
(§2.4), a 44 px icon at the far edge from the thumb. The user found it awkward to
reach one-handed on the phone, and creating a note is the list's main action.

**Decision.** The bar keeps the gear and the app name. New note becomes a 56 px
circle in the accent colour with a white `plus`, 16 px in from the bottom-right
corner of the list view, always visible and absent in the trash. The list keeps
no extra bottom floor for it, at the user's request: the last card can pass under
the button and scrolls clear of it. Toasts rise above it while it is shown.
Desktop and tablet are unchanged.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep the bar icon and add the floating button | Two controls for one action on a screen this small. |
| Hide the button while scrolling down | The user wants it always within reach. |
| A bottom floor under the list so the last card clears the button | Empty space at the end of every list; the user preferred the overlap. |
| Show it in the trash | There is nothing to create in the trash, and the user chose to hide it there. |

**Consequences.** `plus` gains a use and `.i-24` leaves the bar for the first
time. A centred toast at 360 px overlaps the button, so the toasts move up by the
button's height plus 12 px whenever it is shown.

---

## ADR-033 - Updater failures say which side failed

**Status:** Accepted · **Date:** 2026-11-21 · **Changes:** `02-architecture.md` §7, `10-conventions.md` §6

**Context.** Every error from `tauri-plugin-updater` became `NETWORK`, and the
Updates tab turns `NETWORK` into "Check your connection and try again." On
2026-11-21 a phone with a working connection showed exactly that for fifteen
minutes, because the published `latest.json` had no Android entry yet (ADR-032).
The same mapping made a dropped download on install read "Could not reach the
sync server."

**Decision.** `commands::updates::update_error` classifies the plugin error:

| Plugin error | Code | The reader sees |
|---|---|---|
| transport failure (`Reqwest`, not decode or status) | `NETWORK` | Check your connection and try again |
| non-success status, no manifest, unreadable manifest | `UPDATE_SERVER` | The update server is not answering properly. Try again later. |
| no entry for this platform (`TargetNotFound`, `TargetsNotFound`) | `UPDATE_NOT_FOR_DEVICE` | A new version is out, but not yet for this device. Try again later. |
| signature, signed-version or package-format failure | `UPDATE_REJECTED` | The update failed its signature check, so Chayote did not install it. |
| anything else | `INTERNAL` | the generic message |

The plugin's text stays in `details` for the log. The tab words `NETWORK` on
install as a download problem.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Treat a missing platform entry as "up to date" | That is the silent failure `11-verification.md` §4.1 warns about: a broken pipeline would tell every device it is current for ever. After ADR-032 a published release always has the entry, so the case means a broken release and is said honestly. |
| Show the plugin's own message | It is written for developers ("the platform `android-aarch64` was not found in the response `platforms` object"). |

**Consequences.** Three new error codes, which `10-conventions.md` §6 allows
without a breaking change. The frontend needs no case for them: it shows the
message of any code it does not word itself.

---

## ADR-032 - A release stays a draft until every platform is in `latest.json`

**Status:** Accepted · **Date:** 2026-11-21 · **Changes:** `06-platform.md` §3.8.6

**Context.** `tauri-action` created the GitHub Release as published as soon as
the first desktop bundle finished. From then on
`releases/latest/download/latest.json` pointed at the new release, which had no
manifest for the first seconds and no Android entries until the APK job ended,
about fifteen minutes later. Every Android check in that window failed. With
ADR-031 a release starts on every version bump, so the window is no longer rare.

**Decision.** The `version` job opens the release as a **draft** with
`gh release create --draft`, its body from `.github/release-notes.md`. The
desktop jobs upload to it (`releaseDraft: true`), the Android job merges its
keys into its `latest.json`, and only then `gh release edit --draft=false
--latest` publishes it. The read-back of the public URLs moves after the
publish. A draft has no git tag, so a failed run leaves a draft that the next
run for the same version reuses, and no device ever sees it.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Let `tauri-action` create the draft | It finds a draft by listing releases, so two bundle jobs finishing together could each create one, and the release would split across two drafts. |
| Build Android before the desktop jobs | Moves the window rather than closing it: whatever uploads first publishes a partial release. |

**Consequences.** Devices see a release only when it is complete. A failed run
leaves a draft on the releases page for a maintainer to rerun or delete.

---

## ADR-031 - A green push to `main` with a new version releases itself

**Status:** Accepted · **Date:** 2026-11-21 · **Changes:** `06-platform.md` §3.8.5, `10-conventions.md` §11

**Context.** A release was a manual step after the merge: open Actions, run
`release.yml` by hand. The step was easy to forget, and a merged change with no
release never reached an installed app, because the updater only offers what a
GitHub Release announces. The version in `tauri.conf.json` already names what a
release contains, and a release cannot be published twice under one version
without breaking `latest.json` and `requireSignedVersion` (ADR-024).

**Decision.**

1. `release.yml` also runs on `workflow_run` of `CI`, for a completed run on a
   push to `main` whose conclusion is `success`. A red or cancelled CI run
   releases nothing.
2. The `version` job reads the version from `tauri.conf.json` at the CI run's
   `head_sha`. If tag `v<version>` already exists, it publishes nothing and
   leaves a notice; otherwise the desktop and Android jobs build that commit and
   `tauri-action` creates the tag on it (`releaseCommitish`).
3. Therefore **every change merged to `main` that should reach users bumps the
   version** in `tauri.conf.json`, `package.json` and `src-tauri/Cargo.toml`
   in the same pull request (`10-conventions.md` §11).
4. A pushed `v*` tag and a manual dispatch keep working as before.

The user chose this over a bot that bumps the patch version on every merge on
2026-11-21.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| A bot bumps the patch version and commits to `main` after every merge | Every merge becomes an update on every device, including docs-only ones, and the bot needs a way past the rule that nothing lands on `main` without a pull request. |
| Release on `push` to `main` directly | Would build and publish a commit whose CI has not finished, or has failed. |
| Overwrite the existing release when the version did not change | Installed apps compare versions: a rebuilt `0.4.0` is never offered to a device that already has `0.4.0`, and its signatures would replace ones devices already verified. |

**Consequences.**

- Releasing is bumping the version; there is no separate step to forget.
- A merge that forgets the bump ships nothing, visibly: the `version` job's
  notice says so, and the change waits for the next bump.
- Two merges in quick succession queue on the release concurrency group; the
  second sees the first one's tag and skips unless it bumped again.

---

## ADR-030 - The app creates and upgrades the server schema itself

**Status:** Accepted · **Date:** 2026-11-21 · **Changes:** `07-sync-plan.md` §4, `postgres/README.md` §1

**Context.** Sync needed the user to paste `postgres/schema.sql` into the
server by hand before the first sync. A user who skipped it, as the first real
setup did, got a sync error instead of a working server. Nothing recorded
which version of the schema a server had, so a later schema change could only
be another manual step on every server, with no way for an old app to notice
it was out of date.

**Decision.**

1. Server SQL lives in numbered files under `postgres/migrations/`, embedded in
   the app as `SERVER_MIGRATIONS`. `0001_initial.sql` is the former
   `schema.sql`, unchanged.
2. Every sync cycle, right after connecting, reads `max(version)` from
   `chayote_schema_migrations` (a missing table reads as 0). If the server is
   behind, the app applies the missing files in one transaction, after
   `pg_advisory_xact_lock` and a second read under the lock, and records each
   version. Postgres DDL is transactional, so a failure leaves the server where
   it was.
3. A server ahead of the app stops sync with a `VALIDATION` error asking to
   update Chayote on this device. A role that may not create tables gets a
   `VALIDATION` error naming the manual route.
4. Every server migration is idempotent, so running the files by hand stays a
   valid fallback, and a server set up by hand before this ADR is adopted as
   version 1 without change.

The user approved this design on 2026-11-21.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Create the tables only on an empty server, no versions | Solves the first sync and none of the later ones: every schema change would again be a manual step per server. |
| Check once per app launch and cache it | A device that upgrades the server mid-session would leave the others writing to a schema they do not know until restart. The check is one indexed read per cycle. |
| Let an older app keep syncing against a newer server | Safe only if every future migration is additive and every older engine ignores what it does not know; nothing enforces that. Stopping with a reason is recoverable, silent drift is not. |
| A migration tool (sqlx, refinery) | A second migration runner beside the SQLite one, for a handful of files, plus its own bookkeeping table format. |

**Consequences.**

- One extra round trip per sync cycle on an up-to-date server.
- Upgrading the server is irreversible from the old app's side: after one
  device migrates, every other device must update before it syncs again.
- The four `live_*` sync tests set up their server through the same path, and
  four more cover an empty server, two devices migrating at once, a
  hand-applied server and a server ahead of the app.

---

## ADR-029 - One desktop instance, and a startup failure that says why

**Status:** Accepted · **Date:** 2026-11-21 · **Implements:** `06-platform.md` §3.2

**Context.** `06-platform.md` §3.2 required a second launch to focus the
existing window, and nothing implemented it. Two processes each held their own
connection and their own sync service over one database: whichever
whole-document autosave landed last overwrote the other window's edit, and both
sync engines drained one outbox at once. Separately, a database that could not
be opened made the app vanish. Tauri 2.12 does not return an error from
`setup` through `build()`; it panics ("Failed to setup app"), and the release
profile's `panic = "abort"` with `windows_subsystem = "windows"` left no window,
no console and no message.

**Decision.**

1. `tauri-plugin-single-instance` on desktop, registered first so a second
   process stops before any other plugin or the database starts. The running
   instance unminimizes, shows and focuses its window.
2. A failure to find the data folder or open the database is handled inside
   `setup`: the message goes to stderr and to a native error dialog naming the
   folder and the reason, then the process exits with code 1. The dialog is
   `rfd`, the crate `tauri-plugin-dialog` is built on, called directly.

The user approved adding both dependencies on 2026-11-21.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| `tauri-plugin-dialog` for the error | It exists to give the webview a dialog API, which needs a capability and a JS binding nothing here uses; the failure happens before the webview has anything to say. Its blocking call is also documented to deadlock on the main thread, which is where `setup` runs. |
| Return the error from `setup` and report it after `build()` | That branch is never reached: Tauri panics on a setup error instead of returning it. |
| A lock file in the data folder instead of the plugin | Detects the second instance but cannot hand focus to the first, and a crash leaves a stale lock to explain. |

**Consequences.**

- The single-instance handshake is a local channel (`06-platform.md` §1 names
  it per platform), the one exception to "no local socket". Nothing listens on
  the network.
- `AppError::DbOpen`, unused until now, carries the folder-creation failure.
- Android is unchanged: one process per app is the platform's rule already, and
  a startup failure there is reported to logcat only.

## ADR-028 - The trash empties whether or not the note ever synced

**Status:** Accepted · **Date:** 2026-11-21 · **Amends:** `07-sync-plan.md` §5.4, `02-architecture.md` §7

**Context.** Sync Phase E refused a permanent delete while a note's `rev` was 0,
and `notes_empty_trash` skipped such notes, so "a never-pushed note cannot vanish
from another device without ever existing there". Without sync every note has
`rev` 0, so a user who never configured sync could not delete anything
permanently: the button answered "sync first", and Empty trash left every note
where it was. `02-architecture.md` §7 had already named this outcome as the
reason the rule waited for sync, and then it shipped anyway. The user reported
it as wrong on 2026-11-21.

**Decision.** `notes_destroy` and `notes_empty_trash` remove any trashed note,
synced or not. Each removal still appends its `delete` outbox row in the same
transaction (R5), with the note's current `rev` as its base. If sync is
configured later, or the note already exists on a server this device switched
to (whose `rev` the switch reset to 0), the drain pushes that tombstone and the
note stays gone everywhere instead of coming back on the next pull.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep the guard only while sync is configured | A note that is not yet pushed exists on no other device, so there is nothing for the guard to protect; and a configured but failing server would lock the trash again. |
| Drop the outbox row for a never-pushed note | Saves a tombstone write on first sync, but after a server switch `rev` 0 no longer means "never on a server", and a missing tombstone would let the pull resurrect it. |

**Consequences.**

- The "This note has not synced yet" `VALIDATION` error is gone; Empty trash's
  count is every note it removed.
- A first sync after deleting notes offline pushes tombstones for notes the
  server never had. They are a few dozen bytes each (§5.4 keeps tombstones
  indefinitely anyway) and are applied as no-ops by every other device.

## ADR-027 - Sync merges the fields each device touched; the server's copy wins a tag-name or folder-cycle clash

**Status:** Accepted · **Date:** 2026-11-21 · **Amends:** `07-sync-plan.md` §5.1–§5.2

**Context.** An audit of the sync engine found three places where §5 was
either not implemented or not specified, each of which a second device could
reach in ordinary use:

- §5.1 says disjoint fields merge, but the push could not tell which fields a
  device had changed: `dirty` and `updated_at` are per row. A pin or a move
  racing a text edit elsewhere parked a conflict and pushed the stale local
  document over the server.
- Tag names are unique ignoring case on each device and on the server, but
  nothing arbitrated two devices that created `work` and `Work`. The second
  device's push hit the server's unique index for ever, and its pull failed on
  the local index every cycle — no notes pulled at all.
- §5.2 made a folder move LWW on `parent_id`, which lets two moves hand the
  server both halves of a cycle. A local cycle hung every subtree walk.

**Decision.**

1. *Fields this device touched are read from its unsent outbox rows*, whose
   payloads already name what each write wrote. Those fields stay local; every
   other field, the document included, is taken from the server. A row with no
   readable payload claims every field. Only a document both sides changed parks.
2. *The tag already on the server wins a case clash.* The local tag folds into
   it: links move, the affected notes are queued with a tags-only change, the
   local tag is dropped and tombstoned if the server held it.
3. *The first push wins a cycle.* The push checks the server's ancestors of the
   new parent and rebases instead of writing a cycle; the pull files a folder
   that would close one at the root and queues it back to heal the server.

Both clash policies were chosen by the user on 2026-11-21.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Per-field LWW on the row's `updated_at` | A row is newer because *something* changed. A remote text edit made every metadata field look newer there, so a local pin lost to a value nobody set. |
| Store a base snapshot per note to diff against | Exact, but a new table and a write on every save; the outbox already records intent. |
| Oldest `created_at` wins a tag clash (closest to "first-created spelling") | Depends on device clocks, and needs the server's row renamed or deleted from under every other device that already uses it. The server's row is the one every device can see. |
| Both folders go to the root on a cycle | Simpler, but drops both users' moves where keeping the first loses neither silently. |

**Consequences.**

- `07-sync-plan.md` §5.1, §5.2 and §8, and `03-data-model.md` §3.4 changed with it.
- Migration `0007_tags_live_unique.sql` drops the table-level `UNIQUE` on
  `tags.name` that contradicted §3.4; live names stay unique through the partial index.
- A field both devices changed goes to the device that pushes it last. Without a
  base snapshot the engine cannot tell that the other device changed it too.
- Postgres errors are no longer all `NETWORK`: only an unreachable or unavailable
  server is. Bad credentials or a missing schema are `VALIDATION`; any other
  rejection is `INTERNAL`.

## ADR-026 - The title is only what was typed in the title field

**Status:** Accepted · **Date:** 2026-10-18 · **Amends:** ADR-023

**Context.** ADR-023 separated the title from the document and left the old rule
running underneath: `notes_save` re-derived the title from the body whenever
`title_source` was `auto`, and `notes_set_title` with an empty field put the note
back into that mode on purpose. Both were deliberate. The user found the result
wrong — typing in the first line of a note renamed it — and said it must not
happen at all.

The behaviour was not a bug in the ordinary sense. It was written down, argued
for, and pinned by tests. What it missed is that ADR-023 was decided on a
question about *storage* — one command rather than a field on `notes_save`, so the
autosave would not swallow it — and the derivation branch was kept as the
migration path's home rather than because anyone still wanted the title to track
the body. Once a typed title stopped being derivable, the only notes the rule
still applied to were the ones where nobody had typed one, which is precisely
where it reads as a bug.

**Decision.** The title is what the reader typed in the title field and nothing
else.

- `notes_save` does not read, derive or write `title`. The column is left out of
  its `UPDATE` entirely rather than written from a value it does not use.
- `notes_set_title` with an empty field stores an empty title and
  `title_source = 'auto'`. It no longer reads the document, which also removes
  the one place in that command that touched the body.
- Sync takes the peer's title as it stands. It used to re-derive from the
  incoming document when the local row was `auto`, which meant a remote title was
  replaced by whatever that peer's body happened to start with.
- `derive::title` and `Derived::title` are deleted. Nothing turns a document
  into a title any more, and leaving the function would leave the old rule
  readable in the code.
- A new note is created with an empty title rather than the literal `"Untitled"`
  that `derive::title` produced for an empty document. With derivation gone that
  string would otherwise be stored as though the reader had typed it, synced to
  other devices as a title, and sit beside a cleared title that stores `""`.

**`title_source` keeps its three values.** It is no longer a switch between two
ways of producing a title — `manual` means "typed" and `auto` means "there is
none". The column's `CHECK` constraint, the sync payload and every peer on an
older build are unchanged, so this is not a schema or protocol change. The
`first_heading` value the constraint has always allowed is now unused by this
app; it was already unused before this decision.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Stop deriving once the note has a title, keep deriving until then | The derivation would still be visible — a fresh note typed only in the body would take its title from the first line, which is the thing the user asked to stop. |
| Derive once on first save, then freeze | Same objection, smaller. It also leaves two paths that produce a title from a document, and the second one is the bug. |
| Keep deriving and add a setting to turn it off | The rule was never wanted by anyone who had a title field. A setting for a behaviour nobody asked to keep is a setting nobody will find. |
| Only stop the save path, leave `set_title("")` re-deriving | Clearing the field would still rename the note from the body, which is the same defect with a narrower trigger. |

**Consequences.**

- **A note written only in the body reads as "Untitled"** until a title is typed.
  That is the visible cost, and it is the honest one: the alternative is a title
  the reader never chose. `NoteCard` and `EditorPane` both render an empty title
  as "Untitled" already, so nothing new renders it.
- **`03-data-model.md` §4.1 is amended.** It describes the old rule.
- **`notes_save` is narrower.** It touches the document, the derived columns, the
  folder, the pin and the tag set, and no longer reads two columns it did not
  need.
- **The `auto` branch in `lift_leading_heading_into_title` stays.** That migration
  is one-time and already run; it is what lifted a leading H1 out of existing
  bodies, and it was correct then and remains correct for the notes it has
  already touched.

---

## ADR-025 - Android keeps the Tauri updater's check and download, and supplies its own install

**Status:** Accepted · **Date:** 2026-10-17 · **Amends:** ADR-024

**Context.** ADR-024 shipped the updater for Windows and Linux and left Android
out, on the evidence that `tauri-plugin-updater` declares
`android = { level = "none" }` and that `install_inner` is
`Err(Error::UnsupportedOs)` under `cfg(mobile)`. Both facts are true and both were
read as covering the whole plugin. They cover one function.

The same crate's `check()` fetches the manifest over the same HTTPS path every
platform uses, and `download()` verifies the minisign signature — BLAKE2b-512,
then Ed25519, then the signed version — before it returns a byte. Neither has a
`cfg(mobile)` arm. So the plugin can, on Android, tell the user an update exists,
fetch it over TLS, verify it against the public key compiled into the app, and
then hand back `UnsupportedOs`. An APK arrives verified and has nowhere to go.

ADR-024's answer to that was a disabled button and a sentence. It was the right
answer at the time and it stopped being one the moment the reason for the
limitation turned out to be a single function rather than the platform.

**Decision.** Android keeps the plugin's `check` and `download` unchanged and
replaces only `install_inner`. `commands/updates.rs` writes the verified bytes
into the cache directory and calls a Kotlin plugin, `UpdaterPlugin.kt`, registered
through `PluginApi.register_android_plugin`. It opens a `PackageInstaller`
session, streams the file in with `openWrite`, and commits it.

**Written as a Kotlin plugin, not as JNI.** `PackageInstaller` needs an Activity,
a `BroadcastReceiver` and an `IntentSender`, and none of the three is reachable
from Rust on Android in any way other than JNI. That is the same conclusion
ADR-020 reached for the back button, and it is drawn from the same evidence:
Tauri's Android API stops where the platform's does. One Kotlin file, registered
the way Tauri expects, is smaller and reviewable; the alternative is the same
logic assembled through a foreign function interface.

**`openWrite` rather than an `ACTION_INSTALL_PACKAGE` intent.** Streaming the
bytes into the session means the package never leaves the app: no `FileProvider`
grant, no other app able to read it, and no window in which a file on disk could
be swapped. The `FileProvider` the Tauri template already declares stays for the
template's own reasons and is not used by this path.

**`REQUEST_INSTALL_PACKAGES` and `UPDATE_PACKAGES_WITHOUT_USER_ACTION` are
declared.** The first because Android will not let a non-system installer install
anything without it, and it is granted per app in system settings with no runtime
prompt. The second because it is what lets an app updating *itself* commit a
session with no confirmation. Where the second is not honoured — an installed
target too old for the running release — Android asks the user instead, which is
slower rather than broken, so the flow degrades rather than failing.

**The release APK is signed with a project keystore held as a CI secret.** Not
optional: Android refuses an update whose signing certificate differs from the
installed one, so a debug-signed APK could never update in place. And not the
default debug keystore, which is public knowledge — that would make any APK
claiming to be this app installable.

**The Android release is a separate job in `release.yml`.** `tauri android build`
packages through Gradle, produces no updater artifact and no `.sig`, so
`tauri-action` has nothing to merge. The job runs after the desktop matrix, signs
the APK with `tauri signer sign`, and merges `android-aarch64` and `android-armv7`
into the manifest the matrix published. Both keys point at one APK, because the
APK carries both ABIs; they are separate keys because a device asks for the one
matching its own architecture.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Write the whole updater for Android: own manifest fetch, own signature check, own download | Everything except the install already exists, is already tested, and re-implementing minisign is exactly the sort of quiet duplication that later drifts out of sync with the desktop path. ADR-024 already made this call for Windows and Linux. |
| `ACTION_INSTALL_PACKAGE` with a `FileProvider` URI | About twenty lines and one Intent, and it needs no silent-install permission — but it hands the user a system dialog for something Chayote has already verified, and it exposes the APK to any app holding the URI grant. The extra Kotlin is the price of not doing that. |
| Do it from Rust over JNI | Keeps every line in one language, and makes an Activity, a BroadcastReceiver and an IntentSender into JNI. ADR-020 is the precedent for refusing that. |
| Enable the plugin on Android and leave `install` failing | What ADR-024 would have shipped had the copy been softer: a button that offers an update and then cannot apply it. |
| Keep the disabled button and revisit later | Defensible only while the limitation was believed to be the platform's. It was one `cfg(mobile)` branch. |

**Consequences.**

- **`tauri-plugin-updater` is no longer a desktop-only dependency.** It is
  unconditional, because Android now compiles it for its check, download and
  verification. `plugins.updater` in `tauri.conf.json` was already unconditional.
- **`AppError` gains `UPDATE_PERMISSION_REQUIRED`.** Adding a code is safe
  (`10-conventions.md` §6). The tab words and styles that one differently from
  every other error, because it is not a failure: the bytes stay verified and the
  next press installs them.
- **`REQUEST_INSTALL_PACKAGES` is now declared**, which §4.2 previously recorded
  as "no". The reason it could honestly say no was that nothing could use it.
- **The Android release key is a second unrecoverable secret**, alongside the
  updater's minisign key, and it carries data: losing it means every installed
  build can only be uninstalled, and uninstalling deletes `chayote.db`.
- **An update on Android may still ask the user to confirm**, when the installed
  target is older than the running release requires. That is the documented
  behaviour of `USER_ACTION_NOT_REQUIRED`, not a defect in this code.
  The receiver reads the confirmation screen out of `EXTRA_INTENT` and
  launches it, because dropping it would leave the session staged for
  ever with no error anywhere — the reader would have watched a progress
  bar finish and then seen nothing at all.
- **Still unproved on a device.** Nothing in this repository can watch an APK
  install itself; `11-verification.md` §4.1a has the table of what was
  proved and the gap that only a device closes.

---

## ADR-024 - Releases are GitHub Releases, and the app updates itself on desktop only

**Status:** Accepted · **Date:** 2026-10-17 · **Amended by:** ADR-025 (the Android clauses below)

**Context.** The user asked for automatic updates for the desktop and Android apps, and for a Settings tab with a button to start a check. Nothing in the repository could serve that request, and the reason was not only the missing plugin.

Three things stood in the way.

**The release pipeline published nothing an updater could read.** `release.yml` ran `tauri build` and handed the output to `actions/upload-artifact@v4` (a deprecated major, while `ci.yml` already used `v5`). An artifact bucket is not an HTTP endpoint: reading one needs an authenticated session. `tauri-plugin-updater` fetches a URL. So the first tagged release would have had no `latest.json` for anyone to fetch, and the updater would have been a button that always said "up to date" because every check failed.

**macOS cannot update without code signing, and §3.7 of `06-platform.md` says signing is out of scope for v1.** An unsigned `.app` bundle is not trusted to replace another `.app`. This is a different mechanism from the updater's own signature and the two are easy to confuse: the minisign signature proves the artifact came from the build holding the private key, and has no bearing on whether macOS will accept the bundle inside it. Both must hold.

**~~The updater cannot install on Android at all.~~** ADR-025 established that this was one `cfg(mobile)` branch rather than the whole plugin: `check()` and `download()` have no mobile arm, so only the install was missing and only the install is now ours.

**Decision.** `release.yml` publishes a **GitHub Release** per `v*` tag, using `tauri-apps/tauri-action`, and attaches the signed artifacts plus a generated `latest.json`. `plugins.updater.endpoints` is `https://github.com/vladimirbsuir/chayote/releases/latest/download/latest.json`: static, HTTPS, and readable without a token because the repository is public, so there is no proxy and no credential to rotate. `bundle.createUpdaterArtifacts` is `true` and the public half of a minisign keypair lives in `plugins.updater.pubkey`; the private half is a GitHub Actions secret.

**Windows, Linux and Android update in place. macOS does not** (~~macOS and Android~~), and macOS says so rather than failing: a disabled button and one line of copy naming the platform, which is the same shape as the existing "Sync is unavailable here." fallback in the same dialog. The honest reason is recorded per platform in `06-platform.md` §3.8.

`requireSignedVersion` is on. The endpoint response is not signed, so without it a tampered `latest.json` could announce `0.9.0` while pointing at a validly signed `0.2.0` artifact — a rollback the signature alone does not prevent.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep uploads as workflow artifacts, point the updater elsewhere | There is nowhere else to point it. Every alternative is a host this project does not have, bought to avoid one workflow rewrite. |
| Hand-write `latest.json` in the workflow | Doable, and it is about thirty lines — but across a three-OS matrix it has to pick one artifact per platform key and embed the right signature, and a mistake is a silently broken update path that no test in this repository would catch. `tauri-action` merges the matrix's platform keys into one document and is the tool Tauri documents for exactly this. |
| Ad-hoc sign the macOS bundle (`signingIdentity: "-"`) so macOS can update too | It can be made to produce an artifact, but every update would trip Gatekeeper and ask the user to whitelist the app in Privacy & Security — a worse experience than downloading a `.dmg`, which is what `INSTALL.md` already tells them to do. Deferred behind real Apple signing, which needs a paid account and a device. |
| ~~Write the Android installer by hand~~ | ADR-025 took the deferred branch, with a `PackageInstaller` session rather than the `ACTION_INSTALL_PACKAGE` intent proposed here — the reasoning held, the mechanism was improved. |
| A dynamic update server with a release channel query | A server is a thing to run, secure, back up and keep online, in exchange for channels this project does not have. One public URL and `latest` is the whole requirement. |
| Point the endpoint at a tag rather than at `releases/latest` | Fixes the manifest to one tag, so `latest` has to be moved by hand for every release — a manual step whose omission is invisible until users stop receiving updates. |

**Consequences.**

- **`npm run tauri build` now requires `TAURI_SIGNING_PRIVATE_KEY`.** `createUpdaterArtifacts` makes the bundler refuse to emit unsigned artifacts, which is the intended behaviour and not a defect. `npm run tauri dev` is unaffected. `.gitignore` excludes `*.key` so the key cannot be committed by accident.
- **Losing the private key, or its password, permanently breaks updates for every build already on an updater-enabled version.** There is no recovery short of a new identifier and a new key. The public key is compiled into the app, so it cannot be rotated for existing installs either.
- **A tag that disagrees with `tauri.conf.json` fails the release.** `tauri build` and `latest.json` both take their version from the config, so a tag of `v0.9.0` against a config of `0.1.0` publishes a Release whose name lies about its contents — and `requireSignedVersion` then rejects every update it offers. The `version` job in `release.yml` asserts they match, and a manual dispatch publishes the config's version instead of a branch name.
- **Linux resolves to the AppImage.** Both `.deb` and `.AppImage` are built and both appear in `latest.json`; the plugin's own merge ranks the AppImage signature first, and the AppImage is the one that needs no `sudo` to replace itself.
- ~~**The Android APK is still built locally, not in CI.~~** ADR-025 added the APK to `release.yml` as its own job. ~~`INTERNET` and `ACCESS_NETWORK_STATE` remain the only runtime permissions.~~ ADR-025 declared `REQUEST_INSTALL_PACKAGES` and `UPDATE_PACKAGES_WITHOUT_USER_ACTION` (`06-platform.md` §4.2).
- ~~`tauri-plugin-updater` is a **desktop-only** dependency.~~ ADR-025 makes it unconditional, because Android now compiles it for its check, download and verification..
- `docs/06-platform.md` §3.7 and §3.8, `INSTALL.md`, `05-ui-ux.md` §6.6, `02-architecture.md` §7 and `08-roadmap.md` §3 changed with it, and `prototype/index.html` in the same commit (ADR-016).

---

## ADR-022 - AGENTS.md is the agent onboarding document; work lands via pull request

**Status:** Accepted · **Date:** 2026-10-16

**Context.** ADR-017 made README.md the agent onboarding document, so the
README carried two audiences: a human skimming the product state, and an
agent needing workflow instructions. The §4 instructions grew — onboarding
steps, verification rules, commit and push policy — and the human half paid
for all of it. Separately, collaboration outgrew direct pushes: with a remote
on GitHub, `main` needs a gate between a finished task and a landed one.

**Decision.** Agent onboarding and workflow move to `AGENTS.md` at the root,
which coding agents read by convention without being pointed at it. README.md
keeps §§1–3 (product state, frozen decisions, document index), the repository
layout, and the outstanding manual steps; the sync-readiness rules stay
stated in full in `docs/02-architecture.md` §6 with a pointer from the
README. Topic branches land through pull requests (`gh`), merged when CI is
green; `docs/10-conventions.md` §11 records the rule.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep onboarding in README.md | The file serves two readers with opposite needs — skimmable overview versus exact procedure. It grows in the wrong direction for both. |
| A wiki page or external prompt file | A new artefact to keep in sync, and one more thing a session must be told about — the objection ADR-017 already settled. |
| Direct pushes to `main` with CI watching | CI reports after the fact; a red `main` is already the failure. The PR is the gate, not the notification. |

**Consequences.**

- ADR-017 is superseded, not edited. The one-line first message now points at
  `AGENTS.md` instead of `README.md` §4.
- `main` stays buildable and shippable by construction rather than by luck;
  every landing has a reviewable unit with green gates behind it.
- The `gh` CLI (authenticated once per machine) is how agents push, open
  PRs, and read CI — GitHub Desktop remains the human path and needs nothing.

---

## ADR-021 — Tags stay listed at a zero count; the sidebar creates them

**Status:** Accepted · **Date:** 2026-10-11

**Context.** Since M4 `tags_list` carried `HAVING count > 0`: a tag with no live
notes was hidden on both backends, and `05-ui-ux.md` §6.4 built on it — no add
control in the Tags section, because creating one there would appear to do
nothing, and the M8 removal of the dead `+` cited the same rule. The user
rejected the rule itself: hiding makes tags second-class — they cannot be
prepared before any note carries them — and "appears to do nothing" is a
property of the hiding, not of the button.

**Decision.** Zero-count tags stay listed with `count: 0`, on both backends, and
the Tags section regains its `+` with an inline create like the Folders
section's. Removing a tag from a note still never deletes the tag; deletion is
an explicit act from the tag's own row menu, confirmed with the note count.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep hiding, restore `+` anyway | Recreates the M8 defect verbatim: the new tag is invisible until a note carries it. |
| Show never-used tags but keep hiding all-trashed ones | Two rules where one sufficed, needing a second count to tell them apart; a tag whose notes are all trashed selects into the existing "No notes with this tag" state, which is already honest. |
| Show zero-count tags only in the picker, not the sidebar | Two visibilities for one library; the sidebar and the picker would disagree about what exists. |

**Consequences.**

- Unused tags accumulate until deleted; the row menu's Delete is the cleanup.
- The "No notes with this tag" empty state now also serves never-used tags, not
  just emptied ones.
- `03-data-model.md` §5 loses its `HAVING` clause; `05-ui-ux.md` §6.4 loses the
  no-add-control sentence and gains the menu; the `tag_counts_…` Rust test is
  rewritten around visibility rather than hiding.

---

## ADR-020 — The Android back button is handled in Kotlin, and window insets in CSS

**Status:** Accepted · **Date:** 2026-10-10

**Context.** M7 ran the runtime half on a physical device and found that the mobile
editor was wrong in four ways, none of them visible in a browser. Two of the four were
platform behaviour rather than styling, and both had a prescribed solution in the
specification that turned out to be unbuildable or misplaced.

`06-platform.md` §4.4 said: *"Implement with a Tauri back-button handler, not by
listening for `popstate`."* Tauri 2.12 has no such handler reachable from JavaScript:

- `AppPlugin.kt` registers a `back-button` event whose callback **replaces** its default
  — which is the behaviour §4.4 wants — but `hasListener()` reads `Plugin.kt`'s private
  Java map, populated only by the plugin's own `registerListener`. A JavaScript
  `listen()` goes through Rust's event system and never appears there.
- `Plugin.trigger()` sends only to those same Java channels, so a listener that did
  register would not receive the event either.
- `WryActivity.handleBackNavigation` is the other native hook. `TauriActivity` sets it
  `false`, and `true` installs wry's `goBack`-or-finish callback — never reaching the
  web layer.

Measured on the device with a JavaScript listener in place: the press fell through to
`webView.goBack()`, the WebView had no history, and back in the editor did nothing.

Separately, `enableEdgeToEdge()` in the generated `MainActivity` means the app draws
under the system status and navigation bars, and nothing consumed the insets.

**Decision.** Two different layers, for two different reasons.

**The back button is Kotlin**, in `MainActivity.onWebViewCreate` — the hook
`WryActivity.setWebView` calls once the real WebView exists, which is why it cannot be
done in `onCreate`. It evaluates one expression and, if the web layer did not consume
the press, disables itself and re-dispatches so `AppPlugin` applies the platform
default. The JS side is one function installed by `ipc.ts`; **it lives there because R6
makes that the only module permitted to touch the platform**, and a `window` property
assigned anywhere else would be a second path to it.

**Window insets are CSS** — `viewport-fit=cover` plus `env(safe-area-inset-*)` on
`#root`.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| `history.pushState` per view, driven by `popstate` | Pure JS and no generated code, but §4.4 rejects it explicitly and the rejection is right: popstate is unreliable under gesture navigation. The device runs the three-button nav bar, so this path would have passed here and failed on a gesture device — the worst possible outcome for a test that cannot see the difference. |
| A Tauri plugin in Rust registering `back-button` | `registerListener` is a plugin command, and `trigger` only reaches channels that plugin registered. Plausible, but it is a second event path for one button, and the activity already owns the back dispatcher. |
| A JS `popstate` listener *and* a Kotlin fallback | Two implementations of one rule, which is exactly how the pin reached two implementations and drifted. |
| Kotlin `WindowInsetsCompat` for the insets | Works, but `gen/android/` is generated code a Tauri version bump overwrites, and this is a layout concern the prototype already describes. CSS also keeps it inert on desktop, where the values are 0. |
| Removing `enableEdgeToEdge()` | One line, and it fixes this device — but edge-to-edge is *enforced* on Android 15+ for `targetSdk` 35+, so the defect returns on a newer phone. The CSS is future-proof. |

**Consequences.**

- §4.4 keeps its substance and loses its mechanism. The rule that survives is the one
  that was always the point: **back walks the view stack, and at the root the platform
  decides.** Whether the app can pop is a question for the web layer; whether the task
  backgrounds is not.
- The web layer returns "consumed" or not, so a root press needs no special case in
  Kotlin and no `exit` call. The app never decides when to quit.
- A handler that throws returns `false` rather than swallowing the press. A bridge
  that swallowed it would make back do nothing at all, which is the failure the whole
  path exists to remove.
- The insets live in `base.css` next to the rest of the token layer, and
  `viewport-fit=cover` is load-bearing rather than decorative: without it both `env()`
  values are `0` on Android and the rule silently does nothing.

**A note on what this cost.** Three of the four mobile defects were found by looking at
a real phone, and the fourth — the pin never reaching the list cache — had been wrong on
**desktop since M4** and was found only because the same code was exercised on Android.
No browser test could have caught it: the bug is that a cache was not invalidated, and
a cache is not rendered.

## ADR-001 — Application shell: Tauri 2

**Status:** Accepted · **Date:** 2026-10-07

**Context.** One codebase must ship a real desktop application on Windows, macOS, and Linux, plus a real Android application. The hardest requirement is a mature WYSIWYG editor, and the second is that neither platform should feel like a wrapped web page.

**Decision.** Tauri 2 (Rust) hosting a React 19 + TypeScript frontend.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Flutter | WYSIWYG editor maturity is the binding constraint. There is no ProseMirror equivalent; a Flutter rich-text package would mean building an editor on top of an editor. |
| Kotlin Multiplatform + Compose | Same editor problem, at a higher cost: Compose's rich-text story is a few experimental libraries. |
| Electron | 150 MB+ bundle, ~300 MB resident memory, and no Android story. |
| Web + Capacitor | Acceptable for Android, weak for desktop. Electron packaging on the desktop would reintroduce the cost we just rejected. |
| Native SwiftUI / WinUI | Two or three codebases. Not compatible with a single WYSIWYG editor implementation. |

**Consequences.** Rust is a required language for a first-class contributor. Bundle size stays around 10–20 MB. The WebView version is outside our control, so the frontend must target the oldest supported WebView as a *constraint* — though M6 dropped the obligation to *test* on it, see `06-platform.md` §1. Android release requires the NDK and a signing key.

---

## ADR-002 — Document format: ProseMirror JSON

**Status:** Accepted · **Date:** 2026-10-07

**Context.** The content model must survive sync, support structural conflict handling, and not be hostage to a rendering format.

**Decision.** The ProseMirror JSON tree is the single source of truth. HTML is generated on export and clipboard-out. Markdown is not stored.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| HTML as storage | Loses structure HTML cannot express. Round-tripping through a sanitiser on every sync merge is lossy. XSS surface on every read. |
| Markdown as storage | The rich text model is strictly more capable, and Markdown cannot represent the task list state, code block language, or heading structure without ambiguity. Round-tripping loses formatting. |
| CRDT (Yjs) | Correct merge semantics, but changes the storage model from a JSON document to an update log, which breaks FTS5 over `plain_text` and roughly doubles editor complexity. Revisit only if real-time collaboration becomes a requirement. |

**Consequences.** The schema in `04-editor.md` §1.2 is frozen; changing it is a migration affecting every note. `plain_text` is derived and must be recomputed deterministically so that any device can reproduce it (**R9**). Export formats are implemented on demand and are never a source of truth. **`title` is the one exception, since ADR-023:** it may be typed by the user, and it is then carried by the row and synced like any other field rather than derived.

---

## ADR-003 — Data access: `rusqlite` behind repository traits

**Status:** Accepted · **Date:** 2026-10-07

**Context.** FTS5 must stay consistent with the notes table, derived columns must be atomic with the row write, and the storage layer must be replaceable when sync arrives.

**Decision.** `rusqlite` (bundled SQLite) in Rust. Traits `NotesRepo`, `FoldersRepo`, `TagsRepo`. The frontend calls Tauri commands and never sees SQL.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| `tauri-plugin-sql` for the app's data | Derived columns and the FTS index need multi-statement transactions. The frontend would hold the transaction, which pushes schema decisions into the UI. |
| `sqlx` | Async, but there are no concurrent queries worth the async complexity at this scale. `rusqlite` with a single connection behind a mutex is simpler. |
| Direct SQL from the frontend | No transaction control, no atomic outbox write, and schema leaks into components. The single change that would make sync hardest. |
| An ORM (Diesel, SeaORM) | Migrations and types are well served by hand-written SQL here. The schema is eleven tables. An ORM adds a layer with no leverage. |

**Consequences.** The traits are the seam sync replicates through, but there is deliberately no second implementation: `crate::sync` pushes these rows to Postgres over the wire protocol instead of reimplementing the traits against it. Slight boilerplate cost, paid back once per entity type.

---

## ADR-004 — Search: FTS5 locally, `tsvector` remotely

**Status:** Superseded · **Date:** 2026-10-07, superseded on `feat/sync-mvp`

The remote half never happened and will not: cross-device search was dropped with `07-sync-plan.md` Phase F. What stands: local search uses SQLite FTS5 with `bm25` and external-content triggers. The rest below is history.

**Context.** Search must be instant and work offline. It will later also need to search across devices.

**Decision.** Local search uses SQLite FTS5 with `bm25` and external-content triggers. Remote search, in the sync phase, uses Postgres full-text search with `tsvector` and `ts_headline`.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Postgres full-text search locally | Not available. SQLite has no `tsvector` equivalent. |
| A search engine (Tantivy, Meilisearch) | A second persistence technology and an index to keep consistent with SQLite, for a 10 000 note corpus where FTS5 is already sub-50 ms. |
| `LIKE '%term%'` | Full table scan on every keystroke. Correctness is fine, performance is not. |
| One engine for both | Impossible. FTS5 does not exist in Postgres and `tsvector` does not exist in SQLite. |

**Consequences.** Two ranking implementations must be kept behaviourally consistent. The local one is authoritative for the offline experience; the remote one only widens the result set. Accepted asymmetry, documented in `03-data-model.md` §7.

---

## ADR-005 — Sync direction: Supabase / Postgres

**Status:** Partially superseded · **Date:** 2026-10-07, narrowed on `feat/sync-mvp`

**Context.** Sync will arrive after v1. The architecture must accommodate it without an account gate in front of the writing experience.

**Decision.** Local-first, single-user, provider-agnostic Postgres over the wire protocol — no Auth, no RLS, no second trait implementation — with every v1 row carrying the fields it needs: client-generated UUIDv7, epoch-ms timestamps, `deleted_at`, `rev`, `dirty`, and an outbox. What stands of the original: local-first, and the sync-friendly fields. What fell away: Supabase-specific Auth and RLS.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Supabase from day one | Every read and write would depend on a network round trip, breaking principle 1 and the offline guarantee. |
| Self-hosted sync server | Full operational burden: hosting, TLS, backups, patching. Not the point of this project. |
| CouchDB / PouchDB | Correct replication, but a second persistence technology in a Rust-first app, with no natural Postgres host. |
| Firebase Firestore | Works, but a closed document model and no clean fit with a relational hierarchy of folders and tags. |

**Consequences.** v1 carries the cost of fields it does not yet use — roughly 40 bytes per row. v1 gains the freedom to ship without auth, and sync becomes additive rather than architectural.

---

## ADR-006 — Layout: two panes on desktop, single pane on mobile

**Status:** Accepted · **Date:** 2026-10-07

**Context.** The app is about writing. Chrome must not compete with text.

**Decision.** Two panes on desktop (sidebar 320 px + editor). Overlay drawer at 768–1023 px. Single pane with an in-app view stack below 768 px, driven by the Android back button.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Three panes (folders / list / editor) | Too tight at 13″. Folder and tag navigation collapse into one scrollable region inside the sidebar instead. |
| One pane with overlay lists | Maximum room for text, but navigation becomes a modal overlay, which costs a tap on every note switch. |
| Separate mobile app | Two codebases. Defeats ADR-001. |
| Editor-only, sidebar hidden by default | Nothing indicates a note exists. |

**Consequences.** The sidebar carries three stacked regions: filters, structure, list. It needs a fixed width and a max-height per region. The editor's readable column is capped at 720 px regardless of pane width.

---

## ADR-007 — v1 feature set

**Status:** Accepted · **Date:** 2026-10-07

**Context.** Feature requests accumulate. A personal notes app is judged on whether writing feels immediate, and every feature that touches the writing path is a tax on that.

**Decision.** v1 ships: nested folders, flat tags, pinning, trash, FTS5 search, light/dark/system themes, and the block set in `01-product.md` §5.1. Explicitly out: sync, wiki links, tables, images, attachments, slash menu, command palette, exports, version history, plugins.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Include attachments in v1 | Asset storage, thumbnailing, per-platform pickers, and Android storage permissions. Roughly 8 days, and it puts file-system failure modes in the writing path. |
| Include wiki links | Needs a reference index and a second parsing layer over the document. |
| Include the command palette | v1's shortcuts are sufficient; the palette earns its cost only past a certain number of actions. |
| Include syntax highlighting | Nice, but it pulls in a tokenizer and a second colour theme to maintain. |
| Include sync | See ADR-005. |

**Consequences.** v1 is roughly 24 days and ships a coherent, complete app. The full candidate queue with estimates is in `08-roadmap.md` §3, so nothing is lost by deferring.

## ADR-008 — Styling: Tailwind CSS v4 with CSS custom properties

**Status:** Accepted · **Date:** 2026-10-07

**Context.** Themes must switch instantly without a re-render, and both WebViews must render identically.

**Decision.** Tailwind v4 for layout and utilities. All colour, spacing, and type values live as CSS custom properties on `:root`, switched by `[data-theme]`. Tailwind tokens reference those variables.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| CSS Modules | No design-token discipline by default; easy to end up with one-off colours. |
| Plain CSS | Same problem, plus more boilerplate. |
| CSS-in-JS | Runtime cost in the editor's hot path, and a dependency to keep current. |
| Theme object in JS | Theme switching would re-render the ProseMirror subtree. CSS variables switch the theme with no re-render. |

**Consequences.** No raw colour literals in components. Adding a theme is a token block, not a code change. ProseMirror must be configured to consume the variables rather than emit its own colours — TipTap's default `class` attributes are stripped in `04-editor.md` §4.1, and the editor stylesheet reads the tokens.

---

## ADR-009 — Native window decorations in v1

**Status:** Accepted · **Date:** 2026-10-07

**Context.** A custom title bar looks more minimalist than a native one.

**Decision.** Keep native decorations. Custom title bar only if the user asks for it later.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| `decorations: false` plus a custom bar | Loses native window snapping on Windows, the macOS traffic-light conventions, and Wayland compatibility. Requires a drag-region implementation and per-OS layout work. |
| Native on desktop, hidden on Android | Android already has no decorations, so this is the status quo. |

**Consequences.** A few pixels of chrome the app does not draw. In exchange, window management works correctly on all three desktop platforms.

---

## ADR-010 — The nine sync-readiness rules

**Status:** Accepted · **Date:** 2026-10-07

**Context.** Sync arrives after v1 and will touch the schema, the write path, and the error contract. Retrofitting those is far more expensive than honouring them now.

**Decision.** Adopt the nine rules in `02-architecture.md` §6 as review criteria. The most consequential:

| Rule | Prevents |
|------|----------|
| R1 client-generated UUIDv7 | Server-assigned IDs, which would make offline creation a round trip and risk ID reuse after deletion |
| R2 UTC epoch ms | Device clock skew corrupting merge order |
| R3 soft deletes only | Deletions that cannot propagate to other devices |
| R4 `rev` plus `dirty` | No way to distinguish "unchanged" from "newer than I last saw" |
| R5 all writes via the repository | Non-atomic row + outbox writes, which lose changes on crash |
| R6 no storage access in UI | A UI coupled to SQLite, unreplaceable when sync arrives |
| R7 stable error codes | Error handling that breaks when the backend changes |
| R8 forward-only migrations | A device offline across a release being unable to start |
| R9 everything derived | Two devices deriving different values from the same document, permanently |

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Add sync-friendly fields later, in one migration | The rules are only cheap while the schema is small. Retrofitting atomic outbox writes into a service layer that was not designed for transactions is a rewrite. |
| Ignore sync readiness | The user has stated sync as a goal. Designing against it is the point. |

**Consequences.** Roughly 40 bytes per row of currently-unused metadata, plus a slightly more disciplined service layer. Cheap insurance. A reviewer must reject any change that breaks a rule; that is a review process, not a technical constraint, and it depends on whoever picks this up next knowing the rules exist.

---

## ADR-011 — Pinning replaces favourites; notes are not manually ordered

**Status:** Accepted · **Date:** 2026-10-07

**Context.** The draft schema had both `is_favorite` and `is_pinned` on `notes`, plus a `position` column intended for drag-reordering the note list. Three flags for two ideas, two of which overlap.

**Decision.** One flag, `is_pinned`. Pinned notes sort above everything in every selection, and a "Pinned" filter shows only them. `notes.position` is removed; the list sorts `is_pinned DESC, updated_at DESC`. Folders keep `position` and remain drag-reorderable.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep both flags | A user cannot explain the difference between "favourited" and "pinned" to themselves. Two filters over one mental model. `is_pinned` already means the more useful of the two. |
| Keep `is_favorite`, drop `is_pinned` | Favourites do not imply position. "Sort by date, but show my favourites at the top anyway" is the actual behaviour people want, and it is what pinning does. |
| Keep both, rename to "Star" and "Flag" | Naming two flags differently does not make them different. |
| Keep manual note ordering | Long-press drag versus scroll on Android, with no keyboard equivalent. See `03-data-model.md` §5.4 for the full reasoning. |
| Drop pinning entirely | Recency alone buries an important note within days. |

**Consequences.** Two columns removed from the schema, one IPC field renamed, three query clauses simplified. The note list has no drag interaction, which also removes a class of touch-conflict bugs. Folders are unaffected — the drag interaction there is already required for re-parenting, so ordering costs nothing extra.

---

## ADR-012 — Product name: Chayote; licence MIT

**Status:** Accepted · **Date:** 2026-10-07

**Context.** The product needed a name, a reverse-DNS identifier that cannot be changed after the Android keystore is generated, a database filename, and a licence.

**Decision.** Name **Chayote**, identifier **`com.chayote.app`**, database **`chayote.db`**, licence **MIT**.

| Reason | Detail |
|--------|--------|
| A chayote (*Sechium edule*) is a mild, faintly sweet, edible fruit, unusual rather than showy | Fits a product that stays out of the way |
| Reads identically in Spanish, Portuguese, English, and Russian transliteration | No per-market localisation of the name |
| Low visual identity | Matches the minimal design intent |
| Short enough for a window title bar and a 48 px launcher icon | No truncation anywhere it appears |
| Distinctive enough to remember, and to allow a `chayote.app` domain later | Leaves room for a public identity |

MIT was chosen over AGPL-3.0 because the intent is personal use with the option to publish later, and MIT places no obligation on that transition. MIT over an explicit public-domain dedication because an explicit grant is easier to rely on.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| `app.chayote` | Not a valid Android applicationId; Android requires at least two segments. |
| `com.chayote.notes` | Redundant. The app *is* Chayote; the identifier should not restate the category. |
| `com.vovab.chayote` | A personal identifier is hard to hand off. `com.chayote.app` is the better long-term brand. |
| AGPL-3.0 | Requires source disclosure for anyone who distributes a build, which is a decision the user has not made. |
| No licence | Legally ambiguous. Explicitly permissive is the safer default. |

**Consequences.** `com.chayote.app` is now frozen. Changing it later requires a new Android package name and a new macOS bundle ID — possible, but it invalidates every installed build and breaks update paths. Any future iOS release must reuse it exactly.

---

## ADR-013 — A clickable HTML prototype precedes M0

**Status:** Accepted · **Date:** 2026-10-07

**Context.** "Minimalist" is subjective and cannot be verified against a written specification. The colour tokens, spacing scale, and type scale in `05-ui-ux.md` §3 constrain the design but do not demonstrate it. Reviewing a real interface costs less than rewriting a component tree after it is built.

**Decision.** A single-file HTML prototype at `prototype/index.html`. Vanilla CSS with the real design tokens, no framework, no build step, no real editor. It covers the desktop layout, the Android layouts, both themes, a representative note list, the folder tree, the tag list, the editor with real content, the status bar, the empty states, and one dialog.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Skip the prototype, build M0-M6 and review at the end | Cheapest in calendar time, but design changes after M3 mean rewriting components rather than adjusting them. |
| Sketch tools (Figma) | Not in the toolchain, not diffable, and not runnable next to the specification. The prototype lives in the repo and stays accurate. |
| Full React prototype | Reuses nothing. A throwaway React app costs more to maintain than a throwaway HTML file and hides the tokens behind JSX. |
| Prototype only, no spec | Design without written rules drifts. The specification is the durable artefact. |

**Consequences.** Roughly 40 minutes of work. Anything in it that contradicts `05-ui-ux.md` is a bug in one or the other, and the disagreement is resolved by updating a document, per `10-conventions.md` §12. Its continued role as a visual reference is settled in ADR-016.

---

## ADR-014 — First launch creates no folders or tags

**Status:** Accepted · **Date:** 2026-10-07

**Context.** Notes apps commonly seed a default folder on first launch — "Notes", "Inbox", "Getting Started" — so the sidebar is not empty.

**Decision.** The first launch starts with an empty database: zero folders, zero tags, zero notes. The first note is unfiled. There is no onboarding tour and no first-run dialog.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Seed an "Inbox" or "Notes" folder | A folder the user did not create and did not ask for. It appears empty until they use it, and they will delete it. |
| Seed a welcome note explaining the app | Violates principle 1, zero interruption. The empty state in `05-ui-ux.md` §8 already says everything that matters. |
| First-run dialog asking for a preference | An account-style gate in front of a notes app. Rejected for the same reason sync is deferred (ADR-005). |
| Seed folder, marked as non-deletable | Worse: a permanent structure the user cannot remove. |

**Consequences.** The empty state must be genuinely good, because it is the first thing every user sees. The sidebar must handle zero folders without looking broken - the Folders and Tags sections collapse to their headers with an inline add affordance. `Q2` in `08-roadmap.md` §6 is closed by this decision.

---

## ADR-015 - Icons are Lucide vectors; emoji are banned from the UI

**Status:** Accepted · **Date:** 2026-10-07

**Context.** The UI prototype used emoji (a pin, a folder glyph) as a fast way to represent icons. The user rejected that and required vector icons throughout, from a unified set so the style stays consistent.

**Decision.** Lucide, via `lucide-react`, bundled at build time. 24 x 24 grid, stroke only, round caps and joins. Sizes are fixed at 16 / 18 / 20 / 24 px with stroke stepping 2 / 2 / 1.75 / 1.5. Icons inherit `currentColor`. The complete inventory is 22 icons, listed in `05-ui-ux.md` §3.3. **No emoji anywhere in the application UI** - not in empty states, not in error states, not in documentation diagrams.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep emoji | Rendering, metrics, colour, and meaning all vary by OS and by the user's font settings. A pin emoji looks different on Windows, macOS, and Android, can be missing in a WebView with an unusual font set, cannot inherit a theme colour, is unreadable at 12 px, and is announced by screen readers as its Unicode description. A polished application cannot ship on them. |
| Icon font (Font Awesome, Material Icons) | Requires a webfont fetch or a bundled font file, produces a flash of missing glyphs, breaks under a strict CSP, and weighs more than the ~22 inline SVGs actually needed. |
| Material Symbols / Material Icons | The filled style conflicts with an outline-based minimal UI, and its variable-font machinery is heavier than needed. |
| Heroicons | Equivalent quality and licence. Rejected only because Lucide's optical weight sits slightly lighter, closer to this design. |
| Tabler Icons | Also equivalent. Same reason - Lucide was the reference set while building the prototype. |
| Hand-drawn one-off SVGs | No shared grid, no shared stroke weight, no shared corner radius. The result reads as assembled rather than designed, which is the exact problem a unified set exists to solve. |

**Consequences.**

- `lucide-react` becomes a frontend dependency (`02-architecture.md` §1.1), imported per-icon so Vite tree-shakes it. No barrel-namespace imports.
- The offline guarantee in `06-platform.md` §1 now covers assets: no font, sprite-sheet, or icon CDN request at startup. Icons are compiled into the bundle.
- The four size classes are a constraint. A fifth size is a design decision requiring an ADR amendment, not a per-callsite choice.
- Stroke width decreasing with size is the detail that makes the set feel coherent. A constant 2 px stroke reads heavy at 24 px and hairline at 16 px.
- `05-ui-ux.md` §3.3 holds the closed inventory. Adding an icon to the UI means adding it there first, which keeps the total small and prevents a slow drift toward a generic icon dump.
- The prototype inlines Lucide paths as `<symbol>` elements to stay a single file with no network. That is a prototype convenience; the app renders React components.

---

## ADR-016 - The prototype is a permanent visual reference, not a disposable mockup

**Status:** Accepted · **Date:** 2026-10-07

**Context.** ADR-013 originally described the prototype as a review tool to be deleted after M3. On seeing it, the user made the opposite assessment: it is the thing an AI or a new contributor should look at when building UI, because it demonstrates "minimalist" far better than the token tables and ASCII wireframes can.

**Decision.** `prototype/index.html` is kept in the repository for the life of the project and is treated as the **visual source of truth**. It sits alongside `docs/05-ui-ux.md`, which remains the written source of truth for rules.

The two have different jobs and neither is derived from the other:

| Artefact | Authority over |
|----------|-----------------|
| `prototype/index.html` | How it looks. Colour, spacing, type, icon size and weight, density, proportion. |
| `docs/05-ui-ux.md` | Why it is that way. Rules, constraints, rationale, interaction behaviour, accessibility. |

When building a component, copy the visual values from the prototype and the behaviour from `05-ui-ux.md`. When they disagree, the prototype is correct for appearance and the document is correct for behaviour, so the disagreement is resolved by fixing whichever one is actually wrong — never by silently ignoring either.

The prototype is a single file with no build step, no framework, and no network access. It opens by double-clicking.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Delete after M3, as ADR-013 originally said | Loses the only artefact that shows what "minimalist" means here. A contributor reading the documents alone would rebuild something competent and subtly wrong. |
| Convert the prototype into the real app | Then it stops being a reference and becomes code that was never reviewed. The value is precisely that it is not the implementation. |
| Keep it as an image or a screenshot | Not diffable, not reviewable in a pull request, goes stale the moment a token changes. |
| Keep it and let it drift freely | A stale reference is worse than none. Drift is the failure mode this ADR exists to prevent. |

**Consequences.**

- Every change to tokens, icon sizes, layout metrics, or copy in `docs/05-ui-ux.md` must be mirrored in `prototype/index.html` in the same change, and vice versa. This is the `10-conventions.md` §12 documentation rule extended to the prototype.
- The prototype stays dependency-free. Adding a build step, a framework, or a CSS import to it destroys the property that makes it useful: it opens anywhere, forever, with nothing installed.
- It shows representative content, not every state. Empty states, one dialog, and both platforms are covered; the full component set is not, and grows as components are built.
- It will fall behind the implementation. That is expected. When a component lands, the prototype is updated to match reality — not the other way around. A prototype that blocks a good implementation decision is the wrong kind of reference.

---

## ADR-017 - README.md is the agent onboarding document

**Status:** Accepted · **Date:** 2026-10-07

**Context.** Sessions end when context fills or attention shifts, and a new session starts with none of that. The specification had to survive the handoff. The first attempt put a 25-line copy-paste prompt into README.md §4 instructing the agent to read README.md and the ten documents — text sitting inside the very file it told the agent to read.

**Decision.** README.md is itself the onboarding document. It opens with the project state, the frozen decisions, and a section (§4.1) that instructs any agent reading it to read the remaining documents, read the prototype, determine the current milestone, present a plan, and stop. The user's only input is the folder path, which a session cannot discover on its own:

```
Chayote. D:\Projects\chayote - read README.md and follow it.
```

The one thing no session can infer is where the repository is, because the session may open anywhere. That single fact is all the prompt needs to carry.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Long copy-paste prompt | Duplicates what the file already says, inside the file being read. Two copies drift apart, and the reader pays for both. |
| Bare "привет, прочитай документы" | Fails in three predictable ways: skips the prototype, re-proposes decided choices, rebuilds the UI from the ASCII diagrams. `README.md` §4.3 tabulates them. |
| External file such as `PROMPT.md` or a wiki page | A new artefact to keep in sync, and one more thing a session must be told about. The README is read regardless of context. |
| Rely on the agent discovering the repository | It cannot if the session opened elsewhere. |
| Exporting the full transcript between sessions | Does not compose with a context budget, and reintroduces exactly the staleness the documents exist to prevent. |

**Consequences.**

- The cost of a cold start is one line of user input and one file read. Every other instruction is in the file, so it cannot be forgotten and cannot go stale.
- README.md carries a second audience. It must stay short enough that a human skimming it is not bored, which is why §1 and §3 are tables of pointers rather than restatements. The reasoning lives once, in `docs/`.
- §4.1 ends with "state the plan and wait for confirmation." The agent proposes, the human approves. Autonomy is not granted implicitly.
- The document set is now load-bearing for the workflow, not only for the design. Editing them carelessly degrades the handoff, which raises the bar for changing them — which `10-conventions.md` §12 already required.
- The prototype is load-bearing in a second way, beyond visual reference: it is step 2 of onboarding, and skipping it is the most common failure mode.

---

## ADR-018 - The frontend runs without Tauri, so the UI is testable in a browser

**Status:** Accepted · **Date:** 2026-10-07

**Context.** The user wants an agent that can check its own work rather than asking a human to open the app at every step. A Tauri window cannot be driven by Playwright - it is a native window, not a page. Naively that would mean every UI change waits for human review, which is the failure mode this project is trying to avoid.

**Decision.** The frontend must run standalone in a browser. All IPC goes through one module, `src/lib/ipc.ts`, which detects the Tauri runtime and falls back to a mock adapter backed by in-memory fixtures when it is absent.

```ts
const isTauri = '__TAURI_INTERNALS__' in window
export const ipc = isTauri ? tauriAdapter : mockAdapter
```

`mockAdapter` implements the same command names as `02-architecture.md` §7, seeded with realistic fixture data — nested folders, ~10 000 generated notes for scroll testing, both themes, notes with and without tags.

**Consequences.**

- Playwright drives the real component tree at every breakpoint in both themes. Layout, focus, keyboard navigation, empty states, and full user flows become automated checks rather than human inspections.
- R6 is enforced structurally, not by convention: one module owns IPC, so the frontend cannot accidentally grow a second path to storage.
- The mock must not leak into production. The `isTauri` branch is the only environment check, and a build without Tauri should fail loudly rather than silently ship a mock.
- `docs/11-verification.md` §3.4 covers the complementary case: native capture of the real window for IPC and database behaviour that a browser cannot prove.
- Android remains unverifiable until the SDK is installed, because there is no equivalent trick for a native WebView. This is stated plainly rather than worked around.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Human reviews every UI change | The user's attention is the scarcest resource in the process. Spend it on judgement, not on regression hunting. |
| Playwright against the packaged app via WebDriver | Tauri WebDriver support requires `tauri-driver`, is Linux-centric, and adds a JVM dependency for a benefit the mock already provides. |
| Test only React logic, never layout | Layout bugs are exactly what a visual test catches and what unit tests miss. |
| Screenshot the native window only | Requires a display, cannot run headless in CI, and is far slower than a browser test. |
| Stub IPC in tests only, not in dev | Duplicates the adapter and leaves `npm run dev` broken in a browser, so the mock would rot untested. |

---

## ADR-019 - The accent is per-theme; a custom accent is used verbatim

**Status:** Accepted · **Date:** 2026-10-10

**Context.** M6 found a defect that had been present since M3. `applyAccent` wrote `--accent` as an inline custom property on `document.documentElement` — the same element that carries `data-theme` — so the value it wrote beat the `[data-theme='dark']` block whatever its specificity. The dark theme's accent was unreachable, and every user, on the default settings, saw the light accent on a dark surface. `05-ui-ux.md` §3.1 and `prototype/index.html` both defined a dark accent, so the code was wrong rather than the documents.

Fixing the cascade exposed the question it had been hiding. The accent is used as *text* on the active folder and tag rows, so it needs 4.5:1 against the surface behind it. Measuring the six presets settled it: **no single value holds 4.5:1 against both themes.** In the light theme alone, Default was 4.25 against `--surface-raised` and Violet was 4.23 — so the sentence in §6.6 claiming the presets each held 4.5:1 against both surfaces was false as written, before dark was considered at all. In the dark theme the same six ranged from 4.27 down to 2.71.

**Decision.** Each preset carries a value per theme, in `--accent-preset-1` … `--accent-preset-6`, redefined by the `[data-theme='dark']` block. `--accent` resolves from preset 1 and nothing writes it inline unless the user has chosen a colour of their own. Each value is its hue at the lightness that clears 4.5:1 against its own theme's `--surface-raised`, adjusted in HSL so hue and saturation are unchanged.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| One accent value in both themes | Fails 4.5:1 in one of them. Every option here is a way of not having to choose; the measurement is the reason this one is gone. |
| Derive the dark value from the hue at runtime | Correct for arbitrary custom colours, and it puts colour maths plus a second rendering of the same colour in the app, to serve a control that is by definition off the preset list. The dialog instead shows a custom colour's measured ratio and warns below 4.5:1. |
| Keep the single value and exempt the accent from the contrast rule | Makes active-row text 2.7:1 for Magenta in dark. §10 says colour is never the only signal, and here the colour is also the only label. |
| Curate twelve values and stop there, leaving custom unaddressed | Leaves the one input that can fail the bar unexplained. The warning is what makes "used verbatim" an honest default rather than a gap. |

**Consequences.**

- Four of the six light values are the reviewed palette unchanged; Default and Violet move. The prototype was updated in the same commit (ADR-016).
- The dark default moves from `#6f9bff` to `#4881ef`, because the old value was chosen for feel rather than measured against the raised surface, and the six now share one rule.
- A stored accent equal to any current *or retired* preset value reads back as "the default", so a settings file written before M6 does not silently become a custom accent and reintroduce the bug.
- `src/styles/tokens.test.ts` asserts the ratio over both token tables. That test is what makes the §6.6 table a fact rather than a claim, and it is the automated contrast check M6's "Done when" requires.
- The rule is one sentence and one number, which is the point: the previous rule was one sentence and one wrong number.

---
## ADR-023 - The note title is a field of its own, and the editor's leading line is not it

**Status:** Accepted · **Date:** 2026-10-17

**Context.** The user asked for the note screen to look like a note: a title field, the date it was last changed beneath it, then the text. Doing that honestly means deciding where the title *lives*, and the answer was not free.

`title` had been derived from the document since M1 (`04-editor.md` §7): the first heading, else the first non-empty block. Three things were wrong with that, and only the first is about looks. The title was a block inside the note's own content, so it appeared in every outline and export as a heading, and there was nowhere in the UI to rename a note as a *title* — only to type an H1. And it was shown twice: in the desktop status bar and in the mobile bar above the editor, neither of them editable, so two labels for one note could disagree.

The schema turned out to be ready for this and had been waiting. `notes.title_source` has carried a `CHECK (title_source IN ('auto','manual','first_heading'))` since `0001_initial.sql`, `03-data-model.md` §4.1 has specified the `manual` branch since it was written, and sync has pushed `title` and `title_source` in both directions all along. The only thing missing was a way to reach it.

**Decision.** The title is a field of its own, written by `notes_set_title`. A non-empty title is stored as `title_source = 'manual'` and kept verbatim by every later save; ~~an empty one returns the note to `auto`, which hands the title back to derivation — so clearing the field is a way of saying "derive it again", not a way of leaving the note nameless.~~ ADR-026 makes an empty title an empty title: nothing derives it from the document any more, so clearing the field leaves the note untitled rather than renaming it from the body. It is one command rather than a field on `notes_save`, for the reason the pin has one: the autosave judges a write by the serialised document, so a title carried in the save input would be judged unchanged and never written.

The field sits above the text with the last-changed date under it, formatted for the reader's own locale. **It sits inside the editor's scroll area, not above it** — `05-ui-ux.md` §2.6 and `prototype/index.html`'s `.editor-scroll > .note-head + .editor` both have it that way, and the first implementation put it beside the scroll container instead, which pinned it: a sibling of a scroller does not move when the scroller moves, so scrolling a long note left the title at the top for ever. The user found that on a phone the same day this ADR landed. The title is gone from the status bar and from the mobile bar, because it is in one place now and that place is editable.

**Alternatives rejected.**

| Option | Rejected because |
|--------|------------------|
| Keep deriving, and only move the H1 out of the body's first line | The title stays something you type by accident and cannot rename as a title. It also leaves `title_source = 'manual'` unreachable and R9 satisfied for a value the product no longer offers. |
| A field that writes into the document's first H1 | Cheaper, and no schema change. But then the title is still a block: it is in the outline, in the plain text, in every export, and it is still not editable as a title. It moves the pixels and keeps the problem. |
| Keep the title in the status bar as well | Two labels for one note, one of them stale the moment the other changes. |
| A fixed date format | The app is local-first with no account and no settings for this; the machine's locale is the only answer available that is right for the reader. |
| Leave existing notes' leading H1 in place | Then the note's name appears twice — once in the field, once as the first line of the text — and the two drift apart on the first edit to either. |

**Consequences.**

- **R9 is amended, not suspended.** `plain_text` is still derived and still recomputed on every write. `title` is derived when `title_source` is `auto` and carried when it is `manual`, and it is synced as a field like any other. The rule the amendment protects is the one underneath R9: a remote device must be able to reach the same values the local device has, and a title the user typed is now among them.
- `save()` reads the stored `title` alongside `title_source` and keeps it when the source is `manual`. Without that the first keystroke in the body blanked the field — a defect the moment `manual` became reachable, and the reason a Rust test pins it.
- **Migration `0006_note_title_field.sql` has no DDL and carries a data pass instead.** A note written under the old rule has its title as its leading H1; the pass moves it into the field, recomputes `plain_text` / `excerpt` / `word_count` from the stripped document, and appends an outbox row so the change reaches other devices. It does not touch `updated_at`: a migration is not an edit, and a library that looked freshly written on the day it upgraded would sort every note to the top of every list. A note that was only a title is left with an empty paragraph, because ProseMirror has no content model without a block.
- The editor's body type drops from 17 px / 1.7 / 14 px to 17 px / 1.5 / 10 px, on paragraphs and lists alike. One rhythm for the body rather than two, and a screen of ordinary prose shows more of itself.
- `docs/01-product.md` — v1 scope, `02-architecture.md` R9 and §7, `03-data-model.md` §3.2 and §4.1, `04-editor.md` §7 and §9, and `05-ui-ux.md` §9 changed with it, and `prototype/index.html` in the same commit (ADR-016).
