# Pipeline learnings

Read this before running the pipeline on a repo. Each run adds what it taught us,
and the lesson is folded into the task files it affects.

## Run log

| Repo | Date | PRs | Result |
| --- | --- | --- | --- |
| cub3d | 2026-12-18 | cub3d #19, #20, #21 | Docs site, CI in image, screenshots + GIF, `make docker` |
| cub3d | 2026-12-18 | cub3d #22 | Render smoke tests for valid maps, committed screenshot; re-audit vs the standard |
| fract-ol | 2026-12-18 | fract-ol #1, #2 | Full 01–08 run; WebGL demo at `/demo/`; reference for `templates/graphics/` |
| cub3d | 2026-12-18 | cub3d #24, #25 | Canvas raycaster demo at `/demo/`, Playwright on built + live site, Fumadocs docs, link previews |
| libft | 2026-12-18 | libft #2 | Tests vs glibc under ASan+UBSan, real C in a WebAssembly playground (clang wasm32, no emscripten), Fumadocs, CI |
| push_swap | 2026-12-18 | push_swap #2 | Replaying checker in Python (all orders of 2-5, random 100/500 with move budgets) under ASan, real C program in a WebAssembly visualiser, Fumadocs, CI |
| minishell | 2026-12-18 | minishell #51 | Browser terminal (TS port of lexer/parser/executor + parse view), pty bash-comparison tests, Fumadocs, CI |
| fract-ol | 2026-12-18 | fract-ol #4 | Playwright, version stamp, share-link fix, Fumadocs docs, link previews |
| ft_printf | 2026-12-18 | ft_printf #2 | 210 checks vs snprintf under ASan+UBSan and as a 32-bit build, real C playground in WebAssembly (JS builds the va_list), Fumadocs |
| libft | 2026-12-18 | libft #4, #5 | libft 2: one canonical library (`src/<category>/`), `sync.sh` vendoring with `libft.lock` and a CI drift check |
| minitalk | 2026-12-19 | minitalk #2 | Ack-per-bit protocol (fix thread #1), sandboxed end-to-end tests, TS visualiser of bits and acks, Fumadocs |
| all C repos | 2026-12-19 | push_swap #4, ft_printf #3, minishell #55, fract-ol #8, cub3d #29 | Every C repo on libft 2.0.1 with `sync.sh --check` in CI |
| get_next_line | 2026-12-19 | get_next_line #1 (fix thread), #2, #3 | ~4,000 checks per build over BUFFER_SIZE 1 to 1,000,000 and bonus fds, real C playground in WebAssembly with BUFFER_SIZE as a runtime variable, Fumadocs |
| philosophers | 2026-12-19 | philosophers #2 (fix thread), #3 | Log checker for nondeterministic output, TSan gate, TS model of the fixed C on a scrubbable timeline, Fumadocs |
| born2beroot | 2026-12-19 | born2beroot #2 | Notes turned into a docs site, `monitoring.sh` test with stubbed `wall`/`journalctl`, browser password-policy checker and broadcast preview |
| cpp-modules | 2026-12-19 | CPP-Module-00 #2, #3; 01–08 build fixes + tests PRs | Nine repos: build fixes for g++/clang++ (fix thread), recorded-run tests under sanitizers in each, one hub site in CPP-Module-00 with a page per module and an exercise runner |
| ft_containers, Inception, webserv | 2026-12-19 | ft_containers #4, Inception #5, webserv #1 | Red-black tree playground checked against C++ traces; real compose stack tested on the runner; 31 recorded HTTP exchanges replayed in CI and shown in an explorer |
| matrix | 2026-12-19 | matrix #24 | Rust library as WebAssembly (no bindgen, 37 KB) in a matrix playground with a draggable 2×2 transform, rustdoc at `/reference/`, fmt + clippy (host and wasm32) in CI |
| inception-of-things | 2026-12-19 | inception-of-things #4, Inception #6 | Part 2 and Part 3 on real k3d clusters in CI (Argo CD deploys the PR commit from GitHub), fixed nonexistent image + missing Argo CD Application, cluster explorer, Fumadocs |
| python-piscine | 2026-12-19 | python-0-starting #2, python-1-array … python-4-dod #2 | Five repos: shared `tests/run.py` with recorded output and saved plots, flake8 + package build in CI, hub site in python-0-starting with a Pyodide runner that re-runs every pure-Python case |

## Build and CI (graphics)

- Old repos never vendor MiniLibX. Fetch it pinned (`f07d00f`), with `MLX_DIR ?=` so CI can use the prebuilt copy in `ghcr.io/mlrcbsousa/minilibx`. (task 07)
- GCC 15 defaults to C23 and GCC 14+ rejects `t_app *` hooks: `-std=gnu17 -Wno-incompatible-pointer-types` on Linux. Flag the real fix (hooks take `void *`) for the human. (task 07)
- `fclean` must only delete the fetched `mlx/`, never `$(MLX_DIR)`. (task 07)
- A CI job that uses the image fails until the image is published and the GHCR package is public. Merge 42-pipeline first.
- MiniLibX windows have no `_NET_WM_PID`: find them by title (`mlx-shot -n`).
- **Audit exit codes and no-display runs.** Re-audit found cub3d's usage exits 0 and fract-ol segfaults with no `DISPLAY` (unchecked `mlx_init()`). Both are source fixes: flag them, don't patch `.c` in a pipeline run. (task 01)
- **Tests must render, not only validate.** Argument/map checks pass even when the window never opens. Start Xvfb in the test script and check each valid mode stays up for ~1.5 s; skip with a note when Xvfb is missing. (task 07)
- **Commit the hero assets.** If `.gitignore` excludes `docs/assets/*.png`, the README image breaks on GitHub. Commit what CI renders. (task 07)
- Test scripts sometimes call the binary with the wrong case (`./cub3d` vs `./cub3D`). Audit this.

## Docs sites and web demos

- **One Pages site per repo.** A repo has one GitHub Pages site, so docs and demo share it: docs at `/`, the demo at `/demo/`. Two workflows that each deploy Pages overwrite each other; use one `pages.yml` that builds both into `site/`. (task 08)
- **Pages is off by default** and the agent cannot turn it on. The first deploy fails with "Ensure GitHub Pages has been enabled". Tell the human up front: Settings > Pages > Source: GitHub Actions, then re-run the deploy. Do it before merging, not after.
- **Links out of the docs app** (`/demo/`, `assets/*`) must be plain `<a>` tags with the base path, not Next `Link`, or the router 404s on them. The template's `StaticLink` MDX component does this.
- **Screenshots from the real binary**, rendered in CI with `mlx-shot`, beat hand-made images: they prove the build works and stay current. Commit them to `docs/assets/` so the README renders on GitHub too.
- **Demo as one HTML file** (esbuild bundle inlined) works on Pages, as a Claude artifact preview, and offline. Inside a Claude artifact, downloads need the `downloads` capability; the code falls back to `<a download>` elsewhere.
- **Port, don't emulate**: one WebGL fragment shader replaced the C pixel loop at 60 fps. Match the C version first (formulas, colours, axis flips, keys), then add browser extras (pinch, capture, shareable URL).
- **Make `r` reset everything** (view, palette, iterations, parameters), not only the view; users expect it.

- **Docs stack is Fumadocs** (ADR 0010, supersedes VitePress/MkDocs): Next static export, `trailingSlash`, `basePath` from `DOCS_BASE_PATH`, static Orama search at `${base}/api/search`. Pitfalls: `editOnGithub` is not a `DocsPage` prop (render the link yourself); Mermaid labels overlap unless rendering waits for `document.fonts.ready` and uses the body font; the page title is `h1.text-[1.75em]`; heading anchors must inherit colour.
- **Link previews are part of the standard.** A shared link with no image looks broken in WhatsApp, Slack, X, LinkedIn, iMessage and Discord. Every page and the demo need `og:title/description/url/image` (absolute URL), `og:image:width/height/alt`, `twitter:card=summary_large_image`, canonical, favicons, apple-touch-icon and theme colour. Cards are 1200x630 JPEG under 600 KB (WhatsApp drops larger ones), rendered once with `web/scripts/og.mjs` and committed. `e2e/meta.spec.ts` checks all of it.
- **Test where you deploy.** Serve the built site under the real base path locally (`.serve/<repo>` symlink) so Playwright catches base-path bugs before Pages does. After deploy, run the same suite with `SITE_URL` against the live site and compare `version.json` with the commit SHA.
- **Playwright CI runs on ubuntu-24.04.** It does not support the 26.04 runners yet.
- **No school names in titles, cards or preview text** (ADR 0011). Keep `basePath` and `SITE_URL` configurable so the rename needs no code change.

## Non-graphics projects (minishell and after)

- **Old C builds break on current GCC in three ways**: C23 default (`-std=gnu17`), `-fno-common` default (globals defined in headers: `-fcommon`), and new `-Werror` warnings. Fix in the Makefile, flag the source fixes.
- **Test shells at the prompt, not by piping stdin.** A shell behaves differently without a terminal (stdio buffering, termios errors). `tests/pty_run.py` types each line into a pseudo-terminal and waits for the prompt; `tests/run.sh` compares stdout and exit code with bash. Drop the shell's own `name: ...` error lines, since a pty merges stderr.
- **Keep failing comparison tests red** and hand the bugs to a fix thread; rebase the pipeline PR on the fix instead of skipping cases.
- **Browser demo for a CLI = a port plus a teaching view.** A shell can't fork in the browser: port the lexer and parser faithfully, simulate programs in `/bin` over an in-memory file system (still found through `$PATH`), and show what the C code builds (tokens, syntax tree). Share links replay commands from the URL hash.
- **A demo should feel like a real machine, not a toy that forgets.** Persist what the visitor makes (files, history, cwd, settings) in the browser: IndexedDB for files, `localStorage` for small settings, under a versioned key, with a Reset that restores the seed. Seed believable content (the project's own sources, dotfiles, `/etc` files with real-looking dates). Persistence needs no backend, so it is not a new concept; a hosted container is (ask first). Playwright must reload the page and check the state survived, and clear storage in `beforeEach`.
- **Themes are part of a terminal demo.** Default to `prefers-color-scheme`, offer a few named palettes as CSS variables on `<html data-theme>`, persist the pick, and colour syntax with the same variables (commands, strings, variables, operators, paths). Check contrast of every palette, phones included.
- **Programs that fork run as the real binary in a browser PC.** v86 (PC emulator in WebAssembly, npm `v86`) boots an Ubuntu 18.04 i386 kernel (last Ubuntu with i386 kernels, from `*.ubuntu.com`) plus a ~1.5 MB initrd (busybox, the program built `-static` in `i386/ubuntu:bionic`, terminfo, an `/init` that loops the program on `ttyS0`). Prompt in ~4 s, ~11 MB total, static files on Pages, no server. Pass the terminal size on the kernel command line; fit xterm.js after `document.fonts.ready` or the columns overflow on phones. Bundle `libv86.mjs` with node built-ins (`crypto`, `fs`, `perf_hooks`...) marked external. Commit the BIOS files. A hosted container per visitor is a new concept (ask first). (minishell #57)
- **Reload tests need a save flag, not a timestamp diff.** A debounced save can finish before the test reads the "before" value, and the wait never ends. Set `data-saved="pending"` when a save is scheduled and `"yes"` when it lands, and wait for `"yes"`.
- **Libraries: run the real C in the browser.** When the code needs only malloc/free/write, `clang --target=wasm32 -nostdlib -ffreestanding` plus stub headers and a 60-line runtime (first-fit malloc with a live-block counter, write imported from JS) gives ~6 KB of WebAssembly. No emscripten. Export the function table for callbacks; JS asks C for function pointers by number.
- **Test libraries against libc under sanitizers.** Compare every function with glibc on edge cases (each ctype value, each byte of the buffer, overlap, sizes around the length) and build with `-fsanitize=address,undefined`. ASan caught an out-of-bounds read that passed every value check.
- **Check the default branch** (`master` in older repos) before opening PRs and in `pages.yml` triggers and deploy conditions.
- **Clean `.gitignore`**: old repos may list local files; replace with build outputs.
- **Programs with `main` and `exit` also run as real C in the browser.** Export a `run(argc, argv)` that calls `main`, build argv in WebAssembly memory, import `exit` as a JS function that throws, collect fd 1/2 from `write`, and make a fresh instance per run (clean globals and heap, like a new process). push_swap is ~4.5 KB.
- **Write the checker yourself** instead of relying on a provided binary (`checker_Mac` only runs on macOS): replay the program's output on a model, check the end state, and pin output budgets just above the current worst case so regressions fail. Also test every permutation of small inputs, it is cheap.
- **Visualiser state bug to avoid**: when loading a new input, reset the replay model before seeking to 0, or a seek that is "already there" replays on stale state. Screenshot mid-run and check the counters add up.
- **iOS zooms into focused fields under 16px** and leaves the page zoomed and shifted (Manuel hit it on the minishell terminal, 14px). Keep fields ≥ 16px on `pointer: coarse`; `templates/docs-fumadocs/web/e2e/mobile.spec.ts` fails on any field under 16px or sideways scroll. Selects count too (libft 15px, push_swap 13px). Fixed in minishell #54, libft #3, push_swap #3.
- **Scrub template comments** that name the pipeline repo with a school name (`site.config.ts` header) when copying the docs template.
- **GitHub Pages paths are case-sensitive and follow the repo name** (`Philosophers` serves at `/Philosophers/`). A site built for `/philosophers/` deploys fine and then 404s live. `pages.yml` sets `DOCS_BASE_PATH`, `SITE_URL_CANONICAL` and the build's `SITE_URL` from `github.event.repository.name`, so the case and a later rename need no code change. Registry URLs use the exact repo name.
- **Use root-relative links in MDX** (`[Web](/web/)`, not `./web`). With `trailingSlash` a relative link resolves against the page, so `./web` on `/testing/` becomes `/testing/web/` and 404s; Fumadocs only rewrites images. `docs.spec.ts` now requests every internal link on every page (found broken links in get_next_line, minishell and philosophers). Quote frontmatter `description:` values that contain a colon, or the MDX loader fails with a YAML error.
- **Grep for leftover names after copying a repo as a template**: base paths, package names and titles of the source repo in `playwright.config.ts`, `next.config.mjs`, `meta.spec.ts`, `package.json`. `grep -rn <source-repo> web website`.
- The docs template's `docs.spec.ts` asset check named cub3d's files; it now checks the preview cards, add the hero image per repo.

## Shared libraries (libft and after)

- **One canonical library, vendored copies, a lock file.** Each repo keeps `libft/` (builds offline with plain `make`) copied by `sh libft/sync.sh <version> [commit]`, which writes `libft.lock` (version, repo, ref, sha256 of the tree). CI runs `sh libft/sync.sh --check` before building, so a hand edit fails. Fixes go to `mlrcbsousa/libft`, then re-sync every repo. Add a `make libft-sync V=x.y.z` target and a README/docs line saying never to edit `libft/`.
- **Pin by commit when tags can't be made.** The session's token gets 403 on creating releases and tags; `sync.sh <version> <commit>` fetches the commit tarball, and the lock records `ref=`. The owner tags the release later (prep script).
- **Merge the drifted copies before extracting.** Five repos had five libfts. Take the union, keep the fixed version of each function (and the newer signature), remove commented-out test mains so norminette passes, then run every repo's tests on the result before swapping it in.
- **A project that *is* one of the library's modules** (ft_printf inside libft's `src/print/`) keeps its own sources and filters the library's copy out of the build (`filter-out libft/src/print/ft_printf%.c`), or the archive holds two `ft_printf.o`.
- **`va_list` by value breaks on wasm32, i386 and arm64 Apple** when passed through a function table. Pass `va_list *`. The WebAssembly build found it; a `-m32` test job keeps it fixed.
- **Swap checks per repo**: diff the prototypes (`grep -E "^[a-z].*\(" include/*.h`), grep the repo for names the new library adds (duplicate symbols), switch `-Ilibft` to `-Ilibft/include`, run `make` twice (no relink), the tests and norminette on `libft/src libft/include`.

## Signals and processes (minitalk and after)

- **Never run a signal-sending test that can target PID -1 or 0 outside a sandbox**: `kill(-1, …)` signals every process you own. Run those cases inside a PID namespace (`unshare --user --map-root-user --pid --fork --mount-proc`, falling back to `sudo -n unshare --pid --fork --mount-proc` where unprivileged user namespaces are off, as on Ubuntu 24.04 runners), and skip them with a notice if neither works.
- **Signals merge**: two of the same pending signal become one. A protocol without an ack loses bits under load; the server should answer every bit to `si_pid` and the client wait for it (with a timeout). The visualiser shows both modes.
- **Async-signal safety**: the handler stores into a `volatile sig_atomic_t`; `main` does the work with the signals blocked outside `sigsuspend`.

## Concurrency and non-C projects (philosophers, born2beroot)

- **Check logs, not exact output, when output is nondeterministic.** philosophers: `tests/check.py` parses the log and checks the rules (timestamps never go back, nobody eats with fewer than two forks, death printed within 10 ms and nothing after, run ends when all have eaten enough). Run under ThreadSanitizer as a separate gate; TSan found a lock-order inversion and an unlock of an unlocked mutex that every log check missed.
- **A threaded program's demo is a model, matched to the C.** Port the scheduling rules (fork order, even ids start late, think time on odd counts) to a deterministic ms-step TS simulation, and pin the classic cases against the C binary (who dies, and when) in Playwright.
- **BUFFER_SIZE-style compile-time constants become runtime variables** in the WebAssembly build (`-include buffer_size.h` defining it as an extern), so one module serves every size. `read()` is imported from JS over an in-memory file.
- **Projects with no program to port** (a server set-up guide): test the scripts with stubbed system commands (`wall`, `journalctl` on `PATH`), and make the demo the parts that are logic: a password-policy checker with the real `pam_pwquality` rules and a preview of the report. CI runners have several network interfaces, which exposed a multi-line `hostname -I` bug.
- **Eval-sheet material becomes a neutral "Checks" page** (commands that prove each part works). The old file stays in git history until the repo is published (task 09).

## Grouped repos (C++ modules and after)

- **One hub per group, in the first repo** (ADR 0001). The hub's `pages.yml` clones the other repos and a collector (`hub/collect.mjs`) builds one docs page per repo plus a shared demo from their sources and recorded test cases. Add a daily `schedule` so changes in the other repos show up; `github.event.repository.name` is empty on `schedule`, so give the base path a fallback (`|| 'CPP-Module-00'`).
- **Programs with fixed output: record runs, check them under sanitizers.** `tests/run.sh` (same file in every repo) builds each exercise with `-fsanitize=address,undefined`, runs folder-based cases (args, stdin, files, filter, stdout, stderr, status, produced files) in an empty temp dir, and fails on any stderr not expected, so every leak or UB report fails. `--update` re-records but refuses to record a sanitizer report. Normalise addresses globally; random or timed lines go through a per-case `sed` filter shown as "(… random)" in the demo.
- **Compilers may legitimately differ** (argument evaluation order changed constructor order in an operator test): keep `stdout.clang++` next to `stdout` rather than loosening the check.
- **clang sanitizers need the runtime**: `libclang-rt-18-dev` is not always installed (missing in the sandbox); install it in the clang CI job when absent.
- **Old macOS C++ breaks on Linux and new GCC**: `uint`, missing `<cstdlib>`/`<limits>`, `-Woverloaded-virtual` from operator= in derived classes, implicit fallthrough, and on GCC 14+ C++20 rules like `Array<T>()` constructor names. Build against GCC 14 (e.g. docker `gcc:14`) as well as the local compiler.
- **A demo for exercises is a runner, not a port**: source with highlighting next to the recorded runs from the real binary, deep-linkable (`#01/ex04/replace`). Strip the school file header from shown sources.
- **A browser port must prove it is the same code.** For data structures, add a trace program next to the tests (`tests/tree_trace.cpp`) that replays op files and prints the structure plus a rule check after every step; record the outputs, port the code line by line to TypeScript with the same `trace()` format, and make Playwright require identical lines. (ft_containers)
- **Check invariants, not only "ft equals std".** The ft-vs-std diff passed while the red-black tree broke its rules (erase fix-up skipped for a nil child, insert fix-up kept looping after a rotation). A rule checker after every operation found both. Use insert-only and erase-heavy op files: each catches a different bug.
- **Default branch is not always `main`.** Older repos use `master`; a workflow with `branches: [main]` never runs. Read `default_branch` from the API and use it in `test.yml`, `pages.yml` and `site.config` `branch`.
- **clang 18 on ubuntu-24.04 picks GCC 14's libstdc++**, and in `-std=c++98` UBSan stops inside `std::vector::insert(pos, first, last)` ("unreachable program point"): the reference `std` build fails, not yours. Use `ubuntu-latest` (26.04) for C++98 sanitizer jobs, and print the reference build's stderr too when outputs differ.
- **Playwright `getByRole(name)` is a substring match**: "Erase" also hits a preset called "erase the root". Pass `exact: true` for toolbar buttons. Specs are ESM: use `fileURLToPath(new URL(..., import.meta.url))`, not `__dirname`.

## Infrastructure repos (Inception and after)

- **Test the running system in CI, not just the files.** GitHub's runner has Docker and full network: `make` the whole stack on a fresh `.env` with random passwords, then a shell checker (`tests/stack.sh`) asserts what a reviewer would: own images and entrypoints, only the intended port published, TLS versions with the certificate verified against the local CA (never `curl -k`), users, database access, restart after `kill -9` of the main process, data surviving `down && up`. The cloud sandbox cannot reach package mirrors (Alpine CDN is blocked), so iterate on CI with a draft PR.
- **The checker finds real bugs.** Inception: MariaDB's anonymous `''@'localhost'` user (left by `mysql_install_db`) shadowed `'user'@'%'` for local logins; `set -x` in an entrypoint printed passwords into `docker logs`; `make clean` removed every container and image on the machine. Grep entrypoints for `set -x`, and Makefiles for unscoped `docker rm $(docker ps -qa)`.
- **Use `<name>.localhost` for local domains**: it resolves to loopback without editing `/etc/hosts`, and `curl --resolve` covers CI. Replace school domains in configs this way.
- **A demo for config-heavy repos is an explorer of the real files**: bundle the repo's Dockerfiles, scripts and configs at build time; scenarios are steps that each reference a line by text (`{ file, find }`); the build and Playwright fail when a referenced line disappears, so the explanation cannot drift from the code.
- **Plain HTTP to nginx's TLS port answers `400`**, it is not "refused": test for the status code.

## Servers and team forks (webserv and after)

- **Record real exchanges, replay them in CI, show them in the demo.** `tests/http/cases.txt` (name | config | port | curl args | what it shows) and `tests/http/run.py` start the server per config, send each case with curl, normalise (drop `Date`, hash binary bodies, `<repo>` for absolute paths, fixed-width placeholder for mtimes) and diff against `tests/http/out/`. The browser explorer bundles the same recordings, so the demo is the test data. Run cases in file order and restart the server when the config changes (upload, then get, then delete).
- **Make output deterministic in the code when it is a real improvement**: autoindex listed entries in `readdir` order, which differs between filesystems; sorting by name (as nginx does) fixed CI and the UX.
- **Virtual hosts: send the port in Host** (`Host: name:10000`) as browsers do; a bare `Host: name` means port 80.
- **Committed binaries rot**: macOS test binaries in the repo made `make` "up to date" on Linux and then ran as shell scripts (creating junk files). Remove built binaries from git; bundled interpreters (php-cgi needing OpenSSL 1.1) need a system fallback.
- **Old doctest on glibc ≥ 2.34** fails to compile (`SIGSTKSZ` not constant): build with `-DDOCTEST_CONFIG_NO_POSIX_SIGNALS`. Link unit tests against every source except `main()` instead of hand-kept lists, and build them with ASan like the program; a suite that only passes by luck (uninitialised fields) shows up.
- **Team forks**: PRs go to the fork's default branch (`master` here), credit the team in README and docs, and leave teammates' notes in place (moved to `notes/` when the docs folder becomes the site, since the template syncs every file in `docs/`).
- **Docs template copies all of `docs/`**: non-MDX files there (`.ts` sketches) break the Next type check.

## Kubernetes repos (inception-of-things and after)

- **Run the manifests on k3d in CI**: k3d is K3s in Docker with the same Traefik, so Vagrant/K3s manifests run unchanged on a hosted runner (`k3d cluster create --port 8081:80@loadbalancer`, then curl with Host headers). Install k3d from its GitHub release binary. VirtualBox VMs cannot run there: lint those parts (shellcheck, `ruby -c Vagrantfile`).
- **GitOps end to end on a PR**: point the Argo CD Application's `targetRevision` at `github.event.pull_request.head.sha || github.sha`; Argo CD fetches that exact commit from GitHub, so the test covers the change itself. Check Synced/Healthy, the served response, and self-heal (scale by hand, wait for the replicas to return).
- **Run the repo's own setup scripts in the test** rather than re-implementing them: that is how the first run found an image name that does not exist (`mvan-pee/...`, Docker Hub names cannot contain `-`) and a Part 3 with no Application at all. Check image names against the registry API (`auth.docker.io` token, then `registry-1.docker.io/v2/<repo>/tags/list`).
- **Keep the Application outside the watched path**: Argo CD applies everything under `path` into the destination namespace.
- **kubeconform for CRDs**: add the datreeio CRDs-catalog as a second `-schema-location` to validate `argoproj.io` Applications strictly.
- **Explorer gotcha** (also in Inception): scrolling to a highlighted line via `offsetTop` needs `position: relative` on the scrolling `<pre>`; test that the line's box is inside the code box on the phone project.

## Rust repos (matrix and after)

- **Rust to WebAssembly without wasm-bindgen**: add `crate-type = ["rlib", "cdylib"]`, a `#[cfg(target_arch = "wasm32")] mod wasm;` with `#[no_mangle] extern "C"` functions over a `static mut` f32 buffer (inputs and outputs at fixed offsets), and `cargo build --release --target wasm32-unknown-unknown --lib`. Release profile `opt-level = "s"`, `lto = true`, `panic = "abort"` gave 37 KB. Check sizes in the export and return an error code before calling library code that panics: a panic is a trap in the page.
- **Read the buffer through a fresh `Float32Array` on every call**: the allocator can grow memory, which detaches older views.
- **Inline the module**: esbuild `loader: { ".wasm": "binary" }` plus a `declare module "*.wasm"` gives the bytes to `WebAssembly.instantiate`, so the demo stays one self-contained HTML file.
- **Test the module with the Rust tests' own values** (known determinants, inverses, ranks) through a `globalThis` probe, so a wrong build or a broken bridge fails Playwright.
- **rustdoc next to the docs site**: copy `target/doc` to `site/reference/`, not `site/api/`; the Fumadocs template already serves `/api/search`.
- **CI**: `dtolnay/rust-toolchain@stable` with `targets: wasm32-unknown-unknown` and `Swatinem/rust-cache`; run clippy for the host with `--all-targets` and again for wasm32 (`--lib`), since the wasm module is only compiled there.
- **Draggable canvases on phones**: keep the content above the canvas a fixed height while dragging (a result note that wraps to another line moved the canvas under the finger), freeze any auto-zoom during the drag, and test the drag on the phone project too.

## Python repos (python modules and after)

- **Recorded-run tester in Python**: one `tests/run.py` copied into every module repo, cases in `tests/cases.txt` (`name | folder | command | about`), recordings in `tests/out/`. Run each case as `python <command>` in the exercise folder with `PYTHONHASHSEED=0`, `COLUMNS=80`, `MPLBACKEND=Agg`.
- **Read output as bytes**: text mode turns a progress bar's `\r` into newlines. Decode the bytes and keep only the last `\r` segment of each line.
- **Normalise before comparing**: object addresses, random ids, tqdm times, the clock and date, absolute paths (replace the repo root with `<repo>/`, or a recording made locally fails on the runner), and printed sets of strings (sort the items; hash order differs between CPython builds even with a fixed seed).
- **Plots without a display**: a `tests/shim/sitecustomize.py` on `PYTHONPATH` replaces `plt.show()` with saving every open figure to `tests/out/figures/<case>-<n>.png`. The docs pages show those files.
- **Real Python in the browser**: Pyodide from npm (0.22.1 = CPython 3.10, the version the exercises target), copied next to the demo so no CDN is needed. Write the exercise files into a fresh `/work/<id>` folder per run and drop cached modules from that folder before the next one. Mark exercises that import numpy, pandas, matplotlib, Pillow or tqdm as recorded-only; loading those packages is slow and heavy on phones. Playwright runs every pure-Python case in Pyodide and requires the normalised output to equal the recording.
- **Grouped hub CI ordering**: the hub's Pages build clones the module repos' default branch, so merge the module PRs first; the hub PR's build fails until then. Guard optional folders (`tests/out/figures` does not exist in a module with no plots).
- **Python's stock .gitignore ignores `lib/`**: anchor it (`/lib/`) or `website/lib/` of the docs template is silently left out of the commit.
- **Packaging exercise**: give `pyproject.toml` a `[build-system]` with `setuptools>=77` and an SPDX `license = "MIT"` plus `license-files`; the old `license = {file = ...}` warns and stops working in 2027. CI builds the wheel and imports it.

## Process

- Run the whole pipeline (01–08) in one PR per repo; a partial PR (only the demo) leaves the repo half-standard.
- After a squash merge the work branch still holds the old commits. Restart it from `main` (`--force-with-lease`, it only holds merged history) before the next PR.
- The session proxy blocks `repos/{o}/{r}/pages`, so the agent cannot even check whether Pages is enabled. Infer it from the deploy run's error.
- Stacked PRs: when the base PR merges, retarget the next PR to `main` and merge `main` in.
- **Manuel merges fast.** Commits pushed after a merge are lost from the PR: check the PR state before pushing, and open a new PR from the restarted branch when it already merged.
- **Less human in the loop each run** (Manuel, 2026-12-18): merge your own PRs without asking once CI is green, unless the PR introduces a new concept (new stack, new standard, new repo, visibility change). Report after merging.
- **CI runner network blips** (`Failed to connect to github.com` in checkout) are not the PR's fault; the agent's token cannot re-run jobs (403). If the same check passed on the other trigger for the same SHA, note it and merge.
- **Grep for leftover school mentions after a docs migration**: README badges, "Made at", platform notes. `grep -rnI "42 \|school" README.md docs`.
- **"Remember" means bake it into the harness** (42-pipeline tasks, templates, learnings and the private harness), not only a note.
- **Registry URLs put a repo on the demo board.** ft_printf and minitalk ran without adding `demo_url`, so the board missed them; the board build now fails on a piped project without `docs_url`/`demo_url`, and its tests read the seed list from the build instead of a fixed mock list.
- **The pipeline ran on itself** (2026-12-19). It would have stopped at step 1: a repo must be in the registry, and the pipeline was not. Tooling repos get a registry entry (`category: tooling`). A repo whose product is the page itself (the board) keeps it at `/` and puts docs at `/docs/` (`basePath` `/<repo>/docs`); everything else stays docs at `/`, demo at `/demo/`.
- **Docs template:** `scripts/sync.mjs` now skips `docs/adr/` (decision records are not pages), and `site.config.demo` takes `{ text, url }` for a demo hosted elsewhere; `<Hero demoLabel>` renames the button.
- **Name the Pages workflow `pages.yml`.** prep.sh and similar tools re-run workflows matching `pages|docs`; the board's `dashboard.yml` was skipped.
- **Every run is a product update.** Add an entry to `context/updates.yaml` with what shipped, what is proposed next and the learnings, in the learnings PR. The demo board shows it as a changelog and an Atom feed.
- Blog posts go to `mlrcbsousa/manuel.software` (`content/blog/<slug>.mdx`) with a project page (`content/projects/<slug>.mdx`) that links the docs site and demo. Don't invent first-person anecdotes; keep claims to what the code shows.

## Extend (task 10)

- **Sharp snapshots** come from re-rendering at a bigger backing size through the demo's own draw function, not from `toBlob` on the screen buffer. WebGL needs `preserveDrawingBuffer: true` for `toBlob` after a draw. (canvas-capture-share)
- **Record MP4 first**: WhatsApp, Instagram and iOS don't play WebM. Chromium 126+ and Safari record `video/mp4;codecs=avc1`.
- **No auto-download on capture**: on phones it dumps files into Downloads. Show a sheet with Share (file), Save and links instead.
- **Every key needs a button** on a phone. Test with the Pixel 7 project tagged `@mobile`; a wrapping toolbar beats a sideways-scrolling one, because hidden buttons are never found.
- **Bonus build = same sources, `-DBONUS=1`, own object dir and binary** (`cub3D_bonus`, `obj_bonus/`). Guard calls with `if (BONUS)` so the mandatory binary links the same files but never runs them, and make the mandatory parser reject bonus-only map characters. (cub3d)
- **Pixel tests for graphics bonuses**: render a fixed test map on Xvfb, `import -window root`, assert a few known pixels (minimap cell, door texture, sprite core) and count key-colour pixels (must be 0). Break the feature once to prove the test fails. (cub3d `test/bonus.sh`)
- **New wall kinds keep the face axis**: a door hit on an east/west face must sample the texture by `y`, not `x`, or the door renders as one flat colour. Return a distinct face id per axis.
- **Norminette quirks**: a hex literal ending in `D` (e.g. `0xB5651D`) fails as INVALID_SUFFIX; the 42 header file-name line must stay exactly 80 columns.
- **Web build picks every non-invalid map**, so a new map format (bonus chars) must land in the web parser in the same PR, or a map button shows an Error.
- **Fixed-resolution renderers** (raycasters): draw into an offscreen buffer and `drawImage` it scaled with `imageSmoothingEnabled = false`; then a 4K snapshot is crisp without changing the engine.
- **Playwright**: `page.goto` to the same page with only a new `#hash` does not reload, call `page.reload()`. Synthetic pointer events make `setPointerCapture` throw: wrap it.
- **Games want a goal**: the cheapest "beginning of a game" is collectibles plus a timer plus a best time in `localStorage`, and a share text that carries the time.
- **Hover features need a touch mode**: Julia "follow the mouse" becomes "one finger drags the constant" while Follow is on.
- **Game levels from a seed**: generate each level from its number (`grid-dungeon`), keep difficulty in a pure `plan(level)`, and expose a `generate(n)` probe so Playwright checks every level is closed and connected and that size, enemies and enemy health never drop. (cub3d quest)
- **Make dodging fair**: melee enemies wind up (~0.3 s) before the hit lands, a dodge gives a short safe window, slime rolls on the floor so a jump clears it. Tests set a `calm` flag so enemies stand still. (cub3d quest)
- **Raycaster jump**: lift the camera by shifting each wall column and sprite down by `z * HEIGHT / distance`; with `z = 0` the C wall maths stays pixel-identical. (cub3d quest)
