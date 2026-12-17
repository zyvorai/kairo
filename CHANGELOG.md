# Changelog

All notable changes to Kairo are documented here.

## Unreleased

## 0.3.0 — 2026-12-17

### Added

- Run history: a History page keeps your last 20 simulations with their inputs, a blast-radius trend line and the change versus the previous run. Restore re-runs a past run's inputs; export as JSON; delete one run or clear all. Stored only in the browser (localStorage), cleared on sign-out, nothing sent to the server.

## 0.2.0 — 2026-12-17

### Added

- Sign-in: `KAIRO_API_TOKEN` guards every `/api` endpoint with a bearer token (constant-time compare). The console, probes, `/api/v1/version` and `/api/v1/auth/status` stay open; `POST /api/v1/auth/check` validates a token. Without the variable the API stays open, as before.
- Redesigned console: dark by default with a light mode, its own Kairo mark, a sign-in screen that says where the token is, Simulate / Explore / About pages, YAML upload and drop, a fail-on gate, JSON download, Markdown copy, print and Ctrl/Cmd+Enter.
- `scripts/deploy-remote.sh` generates the token on the host on first install and keeps it across redeploys; new `--binary`, `--no-auth` and `--print-token`. `scripts/smoke-remote.sh` sends `KAIRO_TOKEN` and checks that the API refuses requests without one.
- New README, hero, social and capability graphics with the Kairo mark.
- Release workflow: pushing a `v*` tag builds and smoke-tests static binaries for five platforms, publishes a multi-arch image to `ghcr.io/zyvorai/kairo` (tagged with the version without the `v`, and `latest`, with provenance), packages the Helm chart at the tag's version and attaches checksums. The Dockerfile takes a `VERSION` build argument.
- Console: no sideways scroll on phones, and the verdict header stacks on small screens.
- Console graphics: a live dial gauge for the blast radius, a findings severity strip, a cluster map in the hero, pod tiles for drains, CPU and memory bars per node for consolidation, risk bars per node for disruption, a pipeline diagram on About, and a scroll reveal. All of it respects reduced motion.
- Helm chart `charts/kairo`: generated and kept sign-in token (`<release>-auth`), Setura Gateway API front door with TLS (or Ingress), hardened pod, PDB. CI lints it and installs it in kind.
- `kairo rightsize` and `POST /api/v1/rightsize`: request recommendations from supplied CPU/memory usage samples with an explicit percentile and safety-margin model, a distribution-free confidence interval, and a current/optimistic/expected/conservative scenario band for removable nodes and monthly cost through the consolidation engine. Missing data (too few samples, unmatched series, containers without usage) is reported, hostile samples (NaN, infinite, negative, oversized) are rejected.
- `kairo disruption` and `POST /api/v1/disruption`: a published 100-point disruption score per node from PDB pressure, single-replica and all-replicas-here workloads, local state, placement constraints and declared probe startup time, with factor inputs, hard blockers and `unknowns`.
- `kairo resilience` and `POST /api/v1/resilience`: capacity-type/instance-type/zone diversity, pool and zone loss simulation without PDBs, and the findings `RESILIENCE_LOSS_UNSCHEDULABLE`, `RESILIENCE_WORKLOAD_IN_ONE_POOL`, `RESILIENCE_POOL_CONCENTRATION`, `RESILIENCE_FEW_INSTANCE_TYPES`.
- Web console views for disruption risk, right-sizing (paste usage JSON) and pool loss.
- `docs/RESEARCH-disruption-rightsizing.md` (field research, ranked ideas, claims not read from a source marked), `examples/rightsize-cluster.yaml`, `examples/usage.json`, `examples/spot-cluster.yaml`, OpenAPI schemas and e2e coverage for all three.
- `kairo consolidate` and `POST /api/v1/consolidate`: which nodes could be emptied by repacking existing pods (requests, nodeSelector, taints, cordons, PDBs, unmanaged and do-not-disrupt pods), the pods that move, node count before and after, CPU/memory/GPU reclaimed and requested utilisation. Results always list what is not modelled (affinity, topology spread, PV topology, observed usage, and more).
- Optional cost estimates: `-node-hour-price`, `-gib-hour-price`, `-currency` on `plan` and `consolidate`, and `prices` in the API. A monthly delta over a 730-hour month from user-supplied prices, labelled an estimate; no cloud API is called.
- ResourceQuota and LimitRange admission checks for changed workloads and PVCs: `ADMISSION_QUOTA_EXCEEDED`, `ADMISSION_QUOTA_NO_REQUESTS`, `ADMISSION_LIMITRANGE_MAX`, `ADMISSION_LIMITRANGE_MIN`, `ADMISSION_LIMITRANGE_RATIO`; new `limitRangeRisks` counter. All BLOCK.
- Web console views for node drain, consolidation, rollout surge, API removal (target-version selector) and the `plan -explain` change list, and price inputs.
- `docs/openapi.yaml` and tests that keep it in sync with the registered routes and the JSON types.
- `examples/consolidate-cluster.yaml`; e2e coverage for consolidation, prices and the UI assets.

### Changed

- `QUOTA_PRESSURE` is replaced by namespace-aware `ADMISSION_QUOTA_EXCEEDED`.

### Fixed

- `consolidate` ignored a Node annotated `karpenter.sh/do-not-disrupt=true` and could report it removable.
- The README licence badge said Zyvor Production 1.0; the licence is v2.0.
- `QUOTA_PRESSURE` compared cluster-wide request totals with one namespace's quota, producing false BLOCK verdicts for unrelated namespaces.
- `cpuDeltaCores`, `memoryDeltaBytes` and `gpuDelta` subtracted the whole cluster's requests from the proposed objects' requests; they now compare the proposed objects with the live objects they replace.
- The web console no longer interpolates the risk severity into markup unescaped.
