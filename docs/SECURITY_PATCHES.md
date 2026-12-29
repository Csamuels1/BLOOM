# Dependency mitigations and audit allowlist — issue #4

Status: owner-approved audit allowlist for build-time Expo tooling (2026-11-07). See [ADR-0007](adr/0007-dependency-audit-allowlist.md). This is **not** a production signing, clinical, legal, or release-gate waiver.

## Audit allowlist decision (2026-11-07)

Every advisory that reaches the shipped application bundle has been resolved. The only user-facing dependency advisory, `zod` ([GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)), is fixed by pinning the app's `zod` to `4.6.7`. After aligning Expo SDK 57 to its current patch releases (which brought `node-forge` 1.4.3 with an upstream canonical-DigestInfo fix and cleared the nested `zod@3.25.76`), 4 `npm audit` advisories remain. All originate in the **Expo CLI / build toolchain** (`@expo/cli`, `@expo/code-signing-certificates`, `tailwindcss` build chain) and are not part of the bundle shipped to users; the `decode-uri-component` finding is additionally mitigated by package.json `overrides` and `patches/query-string`.

Because these advisories cannot be cleared without upstream Expo releases, the owner approved replacing the previously raw, always-failing `npm audit` gate with an **explicit allowlist gate**:

- The gate is `scripts/security-audit.cjs`, run via `npm run audit:dependencies`.
- It parses `npm audit --json` and **fails on any advisory not on the allowlist**, so a newly introduced advisory, or any advisory on a newly shipped package, still breaks CI.
- Each allowlisted advisory is enumerated with justification in the script and must be mirrored here. The gate reports allowlisted advisories that are no longer present so stale entries are pruned.
- The allowlist records accepted **build-time** risk only. It does not authorize production signing, a release, or any external gate, and it does not cover advisories on shipped runtime dependencies.

Allowlisted advisories (all build-time Expo tooling): `decode-uri-component` (GHSA-qr28-fpjm-wq7f) and `minimatch` (GHSA-g3hv-75wg-m249). (The `deepmerge` and `glob` entries were pruned on 2026-11-17 after `expo-notifications` shifted the dependency tree and those advisories dropped out. The `picomatch` entry was pruned on 2026-11-21 at the Phase 12 gate: `npm audit` stopped reporting GHSA-fc5q-39xc-vjpf while the installed picomatch versions (2.3.2, 4.0.7) were unchanged, so the advisory data changed upstream. If it reappears, the gate fails again and it must be re-assessed, not silently re-added.)

`picomatch` (GHSA-fc5q-39xc-vjpf, high, ReDoS via single-branch repeated extglobs) was added on 2026-11-17 when the advisory was newly published. It affects **all** released versions (`<=4.0.7`, which is the latest — no fixed release exists yet; `npm audit`'s only "fix" is a semver-major react-native **downgrade**, which is not a real fix). Every path into it is build/test-time tooling — `@expo/cli`, `@expo/metro-config`, Metro, `jest-util`, `micromatch`, `readdirp`, `anymatch`, `fdir`, `tinyglobby` — none of which ship in the application bundle, and the glob patterns picomatch compiles come from project/build config, never untrusted runtime input. Prune this entry once an upstream fixed picomatch is available and adopted.

Prefer upstream fixed releases once available, removing each patch and allowlist entry only after equivalent regression tests pass.

## braces 3.0.3

- Advisory: [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm).
- Local patch: `patches/braces+3.0.3.patch`.
- Bound parser stack nesting and recursive compile/expand/stringify AST traversal to 64 levels; reject excessive depth with an explicit SyntaxError before stack exhaustion.
- Tests exercise ordinary nesting, ranges and escaped text, excessive balanced/unbalanced braces and parentheses below the existing input-length cap, and direct deep/cyclic child ASTs.
- Compatibility limit: extreme nesting that previously sometimes worked is now deliberately rejected. This is a local input limit, not an upstream approved change or a general defense against every resource-exhaustion input. Callers must handle invalid-pattern errors; build configuration remains trusted.

## node-forge (patch removed on 2026-11-07; fixed upstream in 1.4.3)

- Advisory: [GHSA-86w9-cpqp-85rv](https://github.com/advisories/GHSA-86w9-cpqp-85rv) and related node-forge advisories.
- The former `patches/node-forge+1.4.0.patch` backported the nested DigestAlgorithm element-count check from [upstream PR #1152](https://github.com/digitalbazaar/forge/pull/1152) while no released fix existed.
- Aligning Expo SDK 57 to its current patch releases brought `node-forge` 1.4.3, whose RSASSA-PKCS1-v1_5 verifier now re-encodes DigestInfo canonically (with and without NULL parameters) and compares bytes — a stricter superset of the patch. The local patch no longer applied and was removed.
- The synthetic-RSA regression tests in `tests/toolchain/pending-security-patches.test.cjs` are retained and pass against unpatched 1.4.3 (valid SHA-256 with present/absent NULL succeeds; extra nested/outer elements and mismatched digests are rejected). They remain regression guards, not a comprehensive cryptographic review; independent security review and real signing qualification remain required.

## Patch lifecycle

1. Use `npm ci` with scripts enabled for app development/builds. Failed patch application must stop installation.
2. Run the full test suite, Expo Doctor and exports after any dependency update.
3. Keep the allowlist gate meaningful: it must fail on any advisory not explicitly allowlisted. Only build-time Expo-tooling advisories may be allowlisted, each with justification here and in `scripts/security-audit.cjs`. Do not allowlist an advisory on a shipped runtime dependency, and do not weaken branch protection, without a separate documented approval.
4. Recheck upstream releases and replace the local mitigations when a compatible published fix is verified.

The URI decoder compatibility patch and scoped coverage YAML override remain documented in ADR-0005; neither is reverted by this work.

## Accepted advisor exceptions

The hosted Supabase security advisor (newer than the local CLI's) reports lint
`0029 authenticated_security_definer_function_executable` (WARN) for five
functions. Each is **intentional**: these SECURITY DEFINER functions exist so
signed-in users can call them, each has a server-side guard, and each is
reviewed below and proven by pgTAP. Accepted 2026-11-24, on the first remote
advisor run after the Phases 7–13 push.

| Function                                           | Why signed-in users must call it                                      | Guard (test)                                                                      |
| -------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `delete_current_user`                              | Deleting your own account must remove the `auth.users` row            | Caller only; refuses with no user (`0004`)                                        |
| `export_current_user`                              | Right of access must include tables clients cannot read               | Every query filtered to `auth.uid()`, no parameters, no staff identities (`0020`) |
| `moderate_post`, `moderate_media`, `review_report` | The only path to change moderation status, so every change is audited | `is_moderator()` from immutable `app_metadata` (`0011`, `0012`)                   |

A new SECURITY DEFINER function needs its own entry here. It is not covered by
this exception.

## Security-definer database functions (Phase 4)

`SECURITY DEFINER` functions run with the definer's privileges and are reviewed
individually (AGENTS.md Supabase standards).

- `public.delete_current_user()` (migration `20261111135613_...`): lets an
  authenticated user delete their own account. It is **scoped strictly to
  `auth.uid()`** — it never takes a target id — so a caller can only ever delete
  themselves. It refuses a call with no signed-in user. Its `search_path` is
  pinned to `public`. **Correction (2026-11-24):** this entry previously said it
  used an empty `search_path` and was revoked from `anon`. Neither was true;
  `anon` could call it, although it refused any call without a user. #55 removed
  all `anon` function access (pgTAP `0019`). It deletes the `auth.users` row,
  which cascades to all owned rows and invalidates sessions. Since #57, staff
  references (moderation audit, `reviewed_by`) are SET NULL, so staff can delete
  their accounts too. Private Storage objects are removed client-side via the
  Storage API beforehand (direct deletes from `storage.objects` are blocked by a
  Storage trigger).
- `public.export_current_user()` (migration `20261124090000_...`, #57): returns
  ALL of the caller's own data as JSON (right of access). It became `SECURITY
DEFINER` because analytics events and crash reports are deliberately not
  client-readable. Safeguards:
  - it takes no parameters;
  - every query is filtered to `auth.uid()`;
  - a call without a signed-in user is refused;
  - staff identities (`reviewed_by`) are never included;
  - `search_path` is empty;
  - it is revoked from `public` and `anon` and granted only to `authenticated`.

  pgTAP `0020` proves the export contains the caller's data in every category
  and none of anyone else's.

`persist_onboarding` is `SECURITY INVOKER` (RLS applies) and forces identity
from `auth.uid()`.

### Community moderation functions (Phase 9, #119)

`public.moderate_post`, `public.moderate_media`, and `public.review_report`
(migration `20261117142356_...`) are `SECURITY DEFINER` so that moderation
status changes can only happen through them, with the audit row written in the
same transaction. Each one:

- refuses any caller for whom `public.is_moderator()` is false (staff role comes
  from immutable `app_metadata`, never user-editable metadata);
- accepts only a fixed set of actions and changes exactly one row;
- inserts a `moderation_actions` row with `moderator_id = auth.uid()`;
- sets an empty `search_path`, is revoked from `public`, and is granted only to
  `authenticated`.

The direct staff UPDATE policies on `community_posts` and `post_reports` were
removed, so a moderator cannot change status without leaving an audit record.
`public.is_pro()` is `SECURITY INVOKER` and reads only the caller's own
subscription row.

## Database advisor hardening (Phase 4 exit gate, #21)

Running the Supabase security and performance advisors against the reconstructed
schema surfaced two findings, fixed in migration
`20261111155704_phase4_advisor_hardening.sql`:

- **`function_search_path_mutable`** — `public.is_moderator()` and
  `public.set_updated_at()` inherited the caller's `search_path`. For
  `is_moderator` (used inside RLS policies to gate staff access) a mutable
  `search_path` is a privilege-escalation surface. Both now pin
  `search_path = ''`; their bodies reference only schema-qualified objects
  (`auth.jwt()`) or `pg_catalog` built-ins (`now()`), so resolution is
  unchanged. The account-lifecycle functions already pinned `search_path`.
- **`unindexed_foreign_keys`** — the `reviewed_by` / `moderator_id` staff
  foreign keys gained covering indexes.

The RLS-enabled and `auth_rls_initplan` advisors were already clean (policies
use `(select auth.uid())`). All five invariants are now encoded as catalog
assertions in `supabase/tests/0005_advisors.test.sql` to prevent regression.

## Advisory review: 2026-12-15 (#169)

Compatible lockfile updates cleared the cross-spawn (critical and high), ws (high), minimatch 11 (high), glob 14 and terser advisories. Five moderate advisories remain, with no compatible fix for the versions our tools pin:

| Package          | Advisories                                                    | Pulled in by                         |
| ---------------- | ------------------------------------------------------------- | ------------------------------------ |
| minimatch 10.2.6 | GHSA-c859-jr93-m5j4                                           | @expo/fingerprint, typescript-eslint |
| glob 7.2.3       | GHSA-c6wh-w8c3-cv3g                                           | Jest 29                              |
| css-what 6.2.2   | GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff | react-native-svg, through css-select |

**Evidence that none ship:** `expo export --platform all --source-maps`, then a scan of the source lists in all three bundles, found zero css-what, css-select, glob or minimatch modules. Repeat the check if the app ever imports `react-native-svg/css`, because that entry point uses css-select.

## Advisory review: 2026-12-21

- **plist** (GHSA-rwwr-mcmf-whxp, high): uncontrolled recursion when parsing binary property lists. Fixed only in plist 5.0.1, but `simple-plist` (used by `xcode` to edit iOS project files at build time) requires plist ^3. Forcing a major version could break iOS prebuilds. It is accepted as build-time only: it parses BLOOM's own project files and is not part of the app bundle. Revisit when `simple-plist` or `xcode` updates.
- **glob** (GHSA-c6wh-w8c3-cv3g) has been removed from the allowlist, because the advisory no longer matches the installed version.
- **parse5** (GHSA-wp8c-jm64-5g84, high): fixed in 8.1.1, but jsdom 20, used by jest-environment-jsdom in jest-expo 57, requires parse5 7. It is accepted as test-only: it parses HTML in the Jest test environment and is not part of the app bundle.

## Advisory review: 2026-12-23

- **postcss-selector-parser** (GHSA-67xj-gfww-g738): the existing override moves from 7.1.6 to 7.1.8, which fixes it.
- **domutils** (GHSA-42h4-gpjh-8xhf, GHSA-67qx-9g9r-35qr high; GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762, GHSA-5pwf-qwq7-cwxj, GHSA-pvqx-4ghw-x6gp moderate): there is no fix within domutils 3, which css-select 5 requires. css-select comes from the optional CSS helper in react-native-svg, and the source-map review on 2026-12-15 showed it absent from all three app bundles. It is accepted on that basis; repeat the check if the app ever imports `react-native-svg/css`.

## Advisory review: 2026-12-29

- **node-forge** (GHSA-4f24-j528-49r3, GHSA-8vcw-c7rf-mfwq, low): compatible lockfile update to 1.6.0, used by Expo CLI and expo-updates code signing.
- **plist** (GHSA-rwwr-mcmf-whxp): removed from the allowlist; the advisory no longer matches the installed version.
