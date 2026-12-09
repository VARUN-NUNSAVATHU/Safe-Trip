# Contributing & Git Workflow

SafeTrip follows a structured **Git Feature-Branch & Conventional Commits** workflow:

1. **Branch Naming**:
   - `main` — production-ready protected branch (validated by GitHub Actions CI).
   - `feat/<scope>` — new product features (e.g. `feat/websocket-live-tracking`).
   - `fix/<scope>` — targeted bug fixes (e.g. `fix/trip-state-transition-guard`).
   - `chore/<scope>` or `test/<scope>` — dependency, CI, or test updates.
2. **Conventional Commits**:
   - `feat(ai): add vector cosine RAG and 12-case safety eval suite`
   - `fix(auth): enforce strict 401 rejection on invalid JWT tokens`
   - `perf(cache): integrate ioredis cache-aside for destination lookups`
3. **Pull Request Gate**:
   - Every PR runs `.github/workflows/ci.yml` (`prisma generate`, `tsc --noEmit`, `jest`, `evalRunner`, `tsc` build).
