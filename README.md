> **Support independent research (one-time or monthly):** [Sponsor on GitHub Sponsors](https://github.com/sponsors/staccDOTsol)

# Material Hunt (HER Hack-Astron #10: Spark x SparkACEHarness)

**Open track.** A local museum-education workflow that turns 24 frozen Metropolitan Museum of Art Open Access (CC0) records into a verified learner worksheet (`outputs/hunt.md`) and teacher answer key (`outputs/teacher.md`), powered by `XHToken/Spark-X2.6-1.7B-GGUF` (Q4_K_M) running locally through `SparkACEHarness`.

## Walkthrough

1. **Source records:** `screens/1.png` - frozen Met collection records (e.g., 437853 "Oil on canvas", 435882 "Oil on canvas").
2. **Raw local inference:** `screens/2.png` - Spark returned `OIL` for 437853 and `CERAMIC` for 435882 via loopback `llama-server`.
3. **Review decision:** `screens/3.png` - independent medium rule returned `OIL` for 435882; disagreement held the painting for teacher review.
4. **Student worksheet:** `screens/4.png` - verified pairs (`437853` + `435809` OIL, `1` + `248466` METAL, `50353` + `39666` CERAMIC) using fixed prompts and original catalogue facts.
5. **Files and verification:** `screens/5.png` - SparkACEHarness `deliverableProblem` passed both files; `446081` (uncertain ivory/bone) and `469960` (marble and glass) held for teacher review.

## Repository layout

- `screens/1.png`..`5.png` - sequential screenshots of the recorded local run.
- `outputs/hunt.md`, `outputs/teacher.md` - delivered learner worksheet and teacher key.
- `outputs/inference.json`, `outputs/runtime.json`, `outputs/checks.json`, `outputs/audit.json`, `outputs/runtime-proof.json`, `outputs/ledger.json` - recorded local outputs, hashes, and verification artifacts.
- `input/met-2026-12-28T063545.json` - frozen CC0 input (`SHA-256 9a013aef64c582faeec672d21c578130b711ee38fb8583b9db9147b031683e66`).
- `src/` - `guide.mjs`, `spark.mjs`, `audit.py`, `cache.mjs`, `collect.py`, `bootstrap.mjs`.
- `PLAN.md` - pre-run acceptance criteria.
- `third_party/spark-ace-harness/` - Apache-2.0 `LICENSE` and `NOTICE`.

## Setup and key metrics

- **Harness:** `XHToken/spark-ace-harness` commit `c0a82c0daec68be692b8feb52cf0c1d5a4240a30` (`verifyModelFile`, `createEdgeModelGateway`, `deliverableProblem`).
- **Model:** `XHToken/Spark-X2.6-1.7B-GGUF` revision `547ea7e236a6021ff027eab8e393f1bc38b6de81`, `Spark-X2.6-1.7B-Q4_K_M.gguf` (1,768,720,512 bytes, `SHA-256 7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7`).
- **Runtime:** Apple M3 Pro (arm64, 36 GiB), macOS 26.6.2 (25G83), Node v26.15.1, Python 3.14.8, `llama-server` 1.1.0 (build 12774, commit 171527522), CPU-only loopback, temp 0, seed 42, max 32 output tokens, thinking disabled, 45s timeout.
- **Results:** 24/24 permitted labels; 18/24 agreement with conservative medium rule (7 workshop matches, 11 shared holds, 6 disagreements held for review); 54.567s model stage (median 1,826.5 ms/req, range 1,355 to 7,375 ms); 58.256s end-to-end guide; 6 works in 3 pairs on student sheet, 1 reserve, 17 held for teacher review, 0 held works leaked onto learner sheet.

## Contributor and disclosure

- **Solo entrant:** Jarett Dunn (`https://huggingface.co/staccs`, `https://github.com/staccDOTsol`, `@staccoverflow`). Individual entry (open to any gender).
- **AI disclosure:** OpenAI Codex developed the exercise, checks, workflow code, local execution, artifact audit, and initial walkthrough text. Local Spark-X2.6-1.7B-GGUF produced the 24 recorded workshop suggestions. No other model classified objects.
- **Packaging and publication:** Verified, sanitized, and published via automated tooling with Jarett Dunn's authorization.
- **Licenses:** MIT for original workflow code (`LICENSE`). Met Open Access facts are CC0 (no images included). SparkACEHarness and Spark-X2.6 are Apache-2.0. llama.cpp and fflate are MIT.
