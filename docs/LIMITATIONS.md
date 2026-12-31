# Known limitations

The single, current list of what Kernova Slides cannot do or has not proven.
Last checked against the code and CI on 2026-12-31 (`0.3.0-alpha.2`).

**Status: alpha, for trusted local projects only. Not ready for general release.**

How to use this file:

- Check here before claiming that a platform or feature works.
- When you fix a limitation, delete its entry and add a `CHANGELOG.md` line.
- When you find one, add it here, not in the worklog or a pull request only.
- "Unverified" means nobody has seen it work. It does not mean it is broken.

## 1. Release blockers

### 1.1 Real builds are not sandboxed

- **Limit:** real mode runs project Python, Manim and LaTeX with the user's own
  permissions. Trust approval is consent, not isolation.
- **Where:** `backend/src/builders/real-builder.ts`,
  `backend/src/core/project-trust.ts`.
- **Rule:** never enable real builds automatically and never weaken the trust
  check. Mock mode stays the default.
- **Done when:** builds run under OS-level isolation, with tests showing that a
  hostile project cannot read files outside its workspace or use the network.

### 1.2 macOS is unverified

- **Limit:** no macOS result exists for Apple silicon or Intel.
- **Why:** in the two failed "Managed toolchain" runs inspected (52556103130 and
  52554137870), both macOS jobs ended with "The job was not acquired by Runner
  of type hosted even after multiple attempts". They ran no steps. Ubuntu and
  Windows passed in run 52556103130, so its red result was not a code failure.
- **Next step:** start the workflow manually with `macos_15_arm_only`, or use
  another macOS runner.
- **Done when:** setup, offline check, smoke and backend checks pass on both
  architectures.

### 1.3 There is no project license

- **Limit:** the repository is public but has no license file.
- **Next step:** the owner must choose one. Agents must not pick it.

### 1.4 The toolchain cannot be redistributed yet

- **Limit:** supplementary TeX packages are not pinned by version or hash, so
  the TeX install is not reproducible. FFmpeg (GPL), TeX Live, PyAV codecs and
  native libraries need a licensing and source-offer review.
- **Where:** `scripts/toolchain-setup.mjs`, `toolchain/versions.json`,
  [TOOLCHAIN.md](./TOOLCHAIN.md).
- **Done when:** every TeX package is hash-locked, as the Typst packages already
  are in `toolchain/typst-packages.lock.json`, and the owner approves the review.

## 2. Desktop app

- **Mock builds only.** The packaged app forces `SLIDEFORGE_BUILDER=mock` in
  `desktop/main.mjs` and ships no toolchain. This is deliberate until 1.4 is
  resolved. Real builds need a source checkout.
- **Linux AppImage only.** There are no Windows or macOS installers. Native file
  dialogs and file associations are untested on those systems.
- **Electron isolation is checked on Linux x64 only.** The smoke test, including
  a WebGL slide, passed locally through the development launcher, the unpacked
  app and the AppImage. Windows and macOS are unverified. CI is set up to run
  the first two, but that packaged step has not run yet.
- **WebGL slides need a GPU in normal runs.** Without one, Electron refuses a
  WebGL context and the slide shows an error and its fallback image. The smoke
  test enables software rendering for itself only, so GPU rendering is untested.
- **The AppImage can start without Chromium's sandbox.** electron-builder's
  default adds `--no-sandbox` to the bundled `.desktop` entry, and its `AppRun`
  adds it when `unshare -Ur true` fails, as it can where user namespaces are
  restricted. Next step: override the entry with `linux.executableArgs` or a
  newer `toolsets.appimage`, and decide how to fail safely in `AppRun`.
- **Packaging warning.** `asar` is disabled because the backend runs from files.
- **Old identifiers remain.** `com.paper-os.desktop`, the `.pos` MIME type and
  the old data path are kept so existing installs keep working. Do not rename
  them without a migration.

## 3. Slides and export

- **PDF export has no outline or deck-wide page numbers.**
  `backend/src/core/deck-assembler.ts` joins separately built slide PDFs. Its
  `slides` result already holds each slide's first page, which an outline needs.
- **Some characters become `?` on placeholder pages.** Titles and captions of
  video and interactive slides support Latin, Greek, Cyrillic and Devanagari.
  Other scripts, emoji and many math symbols (for example ∇ and →) are not in the
  bundled font. Copied Devanagari text comes out in drawing order.
- **Videos and interactive slides are static in PDF.** They export as a poster or
  fallback image.
- **Click-to-source is Beamer-only and approximate.** Typst 0.15.1 exposes no
  source positions for PDF output. In Beamer, images and most math open at
  `\begin{frame}`. See [SLIDE_ENGINES.md](./SLIDE_ENGINES.md).
- **Some Touying features fail offline**, such as `mitex` and `meander`, because
  their packages are not vendored.
- **A successful build can still overflow the slide.** Check the preview.
- **`.pos` checks only literal asset paths.** Dynamic paths and files found
  through external TeX search paths are not detected.

## 4. AI assistant

- It edits **one text slide at a time**. It cannot generate a deck or edit video
  or interactive slides.
- OpenAI is the only provider, and no live request has been tested. Automated
  tests use the fake provider in `backend/src/ai/fake.ts`.
- The **Undo AI edit** button disappears when the page is reloaded or the project
  is reopened, because its state is in `frontend/src/features/ai/store.ts`. For an
  open `.pos` file, undo is also lost when the backend stops, because its
  temporary workspace is deleted.

## 5. Smaller gaps

- Slide, editor and preview pane widths reset on reload. `SplitPane` in
  `frontend/src/ui/index.tsx` does not save its layout; the console pane in
  `Workspace.tsx` does and shows the pattern to copy.
- If the backend is force-killed on Windows, a running build process can survive
  it. On Linux and macOS it is stopped, unless a tool moved itself to another
  process group. The temporary build folder is left behind on every platform.
- There is no large-deck performance benchmark.
- The optional MCP terminal is not sandboxed. It is off unless
  `SLIDEFORGE_ENABLE_TERMINAL=1`.

## 6. CI and test environment traps

- **Runs held at `action_required` need a maintainer's approval.** They have not
  run, so do not report them as passed or failed.
- **"Managed toolchain" has path filters.** Changes to `backend/src/engines/**`,
  `backend/src/core/build-service.ts` or `backend/src/core/deck-assembler.ts`
  alone do not start real Beamer and Typst builds. Start it manually for those.
- **Real-build tests skip silently** without the toolchain. Set
  `SLIDEFORGE_REQUIRE_TOOLCHAIN=1` to make them fail instead.
- **Electron and Chromium previews refuse to run as root** with their sandbox on.
  Run them as another user; never add `--no-sandbox`. As root in a container,
  copy the repository to a directory owned by that user, install there, then:

  ```bash
  runuser -u nobody -- env HOME="$PWD/.home" xvfb-run -a npm run desktop:smoke
  ```

  For the packaged app, run `npm run desktop:pack:dir` there first, then replace
  the npm command with `dist/desktop/linux-unpacked/kernova-slides --smoke-test`.

- **WebGL tests fail where WebGL is unavailable** with "Error creating WebGL
  context". This affects one test in `backend/test/mcp.test.mjs` and one in
  `frontend/tests/interactive-sandbox.spec.ts`. Confirm on an unmodified
  checkout before blaming your change.

## Suggested order

1. Get a macOS result (1.2).
2. Confirm the packaged smoke test in CI, then keep the AppImage sandboxed
   (section 2).
3. Continue the bug-hunting pass. Not yet reviewed in depth: `.pos` save and
   recovery, the server routes, MCP handlers and the presenter.
4. Owner decisions: license (1.3) and toolchain redistribution (1.4).
5. Design build isolation (1.1) before accepting untrusted projects.

New features, such as PDF outlines, wait until the bug-hunting pass is finished.
