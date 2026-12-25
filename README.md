<div align="center">

<img src="internal/web/static/kairo-mark.svg" width="88" alt="Kairo">

# Kairo

**Know the blast radius. Before you deploy.**

Compare a cluster snapshot with a proposed change. Kairo simulates placement, drains, rollouts and cost, then returns **SAFE**, **REVIEW** or **BLOCK**. Deterministic, offline, one Go binary.

[![CI](https://github.com/zyvorai/kairo/actions/workflows/ci.yml/badge.svg)](https://github.com/zyvorai/kairo/actions/workflows/ci.yml)
[![License: Zyvor Production 2.0](https://img.shields.io/badge/License-Zyvor_Production_2.0-1d1d1f.svg)](LICENSE)
[![Go](https://img.shields.io/badge/Go-1.26%2B-00ADD8.svg)](go.mod)

[![Book a demo](https://img.shields.io/badge/Book_a_demo-0071e3?style=for-the-badge)](https://zyvor.dev/schedule?utm_source=github&utm_medium=kairo&utm_campaign=readme_hero)
[![30-day PoC](https://img.shields.io/badge/30--day_PoC-000000?style=for-the-badge)](https://zyvor.dev/poc?utm_source=github&utm_medium=kairo&utm_campaign=readme_hero)
[![Quickstart](https://img.shields.io/badge/Quickstart-7d7aff?style=for-the-badge)](#quickstart)

![Kairo: Kubernetes change intelligence](docs/social/kairo-hero-dark.jpg)

</div>

## Run it in one command.

```bash
go run ./cmd/kairo serve        # open http://localhost:8080
```

Or put it on a server, with sign-in, as a systemd service:

```bash
./scripts/deploy-remote.sh my-host my-user
```

The first deploy generates an API token on the host and prints the one line that reads it. Redeploys keep it.

## See the whole change.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/ux/console-light.jpg">
    <img src="docs/ux/console-dark.jpg" alt="The Kairo console: a BLOCK verdict with the findings behind it" width="860">
  </picture>
</p>

Dark by default, with a light mode. Drop in a snapshot and a proposal and the verdict, the score and every finding appear in one place. Download the JSON, copy a Markdown summary for the pull request, or print it. The gate on the page mirrors the CLI: `kairo plan` exits `3` on BLOCK.

<p align="center"><img src="docs/ux/console-explore.jpg" alt="Explore views: node drain, consolidation, disruption risk, right-sizing, pool loss" width="860"></p>

[Client overview (PDF)](docs/Kairo-Client-Overview.pdf)

---

## Why Kairo

| When this happens… | Kairo gives you… |
|---|---|
| A rollout leaves replicas Pending because the cluster was already full | Greedy pod-fit simulation against allocatable CPU, memory and `nvidia.com/gpu`, with unschedulable replicas reported before deploy |
| A one-line change restarts more workloads than anyone expected | Restart and create estimates for every changed manifest |
| Someone shrinks a PVC or tightens a NetworkPolicy in a big diff | PVC shrink detection and NetworkPolicy, CiliumNetworkPolicy and CiliumClusterwideNetworkPolicy change warnings |
| A strict PodDisruptionBudget blocks the drain mid-change | Strict PDB detection and a drain simulation |
| The API server rejects pods over a namespace quota or outside its LimitRange | `ADMISSION_QUOTA_*` and `ADMISSION_LIMITRANGE_*` findings before apply |
| The cluster is half empty and nobody knows which nodes could go | `kairo consolidate`: which nodes can be emptied, and what that frees (with optional price inputs for a monthly estimate) |
| Requests are far above real usage and nobody can say what right-sizing would free | `kairo rightsize`: requests from your usage samples with an explicit margin, and nodes/cost as an optimistic-expected-conservative band |
| Which node is the safest to remove first | `kairo disruption`: a transparent per-node score from PDBs, single replicas, local state, placement constraints and probe startup time |
| One spot pool or zone disappears | `kairo resilience`: pool and zone loss simulation plus instance-type and zone concentration |
| Reviewers read YAML diffs and guess the risk | A blast-radius score, a LOW/MEDIUM/HIGH level and a SAFE/REVIEW/BLOCK verdict |
| CI has no way to stop a risky change | `kairo plan` exits `3` on BLOCK, with `-json` output for pipelines |

![Capabilities at a glance: Ingest, Simulate, Flag, Decide](docs/ux/readme-capabilities.jpg)

<a id="what-works-in-this-release"></a>

### What works in this release

- Multi-document Kubernetes YAML and JSON ingestion.
- Node allocatable CPU, memory and `nvidia.com/gpu` capacity modelling.
- Existing bound Pod request accounting.
- Deployment, StatefulSet, DaemonSet, Pod, Job and KubeVirt `VirtualMachine` request modelling.
- Greedy pod-fit simulation with unschedulable-replica reporting.
- Node cordon (`spec.unschedulable`) and `NoSchedule`/`NoExecute` taint awareness (excluded unless the pod tolerates them; DaemonSets tolerate cordons automatically and run one pod per eligible node) and `nodeSelector` matching against node labels.
- HorizontalPodAutoscaler awareness: a changed Deployment/StatefulSet with an HPA uses `maxReplicas` as the capacity worst case. `HPA_MAX_UNSCHEDULABLE` is reported when the maximum cannot schedule, `HPA_MIN_EXCEEDS_REPLICAS` when `minReplicas` is above the declared replicas, and `HPA_INVALID_BOUNDS` when min exceeds max. These raise the verdict to at least REVIEW.
- Risks are returned sorted by severity (critical first), then code, then resource, so output is stable.
- Workload restart/create estimates for changed manifests.
- PVC shrink detection.
- NetworkPolicy, CiliumNetworkPolicy and CiliumClusterwideNetworkPolicy change warnings.
- Strict PodDisruptionBudget detection.
- Security findings introduced by a change: privileged containers, `hostNetwork`, `hostPID`, `hostPath` volumes, privilege escalation (not re-flagged when already live).
- Exposure and access control: new `LoadBalancer`/`NodePort` Services, Ingress changes, wildcard Roles/ClusterRoles, `cluster-admin` bindings.
- `kairo plan -format text|json|markdown` (markdown is ready to post as a PR comment) and `-fail-on BLOCK|REVIEW|never` for CI gating.
- YAML flow collections with plain scalars (`{name: web, ports: [80, 443]}`) are parsed, not just JSON-style ones.
- ResourceQuota and LimitRange admission checks (see below), node drain, consolidation and optional cost estimates.
- Blast-radius score, LOW/MEDIUM/HIGH level and SAFE/REVIEW/BLOCK verdict.
- CLI, JSON REST API and polished zero-build web UI.
- Docker image, health endpoint, GitHub Actions CI and unit/integration tests.
- Remote systemd deploy + smoke (`scripts/deploy-remote.sh`).

---

## How it fits together

![Snapshot in; verdict out](docs/ux/readme-how-it-works.jpg)

```text
              Git / Helm / GitOps / CI
                       |
                       v
+--------------------------------------------------+
|                 Kairo simulation                 |
|                                                  |
|  parse -> index live objects -> model capacity   |
|       -> evaluate desired objects -> score       |
|                                                  |
|  scheduling  PVC  PDB  quota  policy  KubeVirt  |
+---------------------+----------------------------+
                      |
            +---------+---------+
            |         |         |
           CLI       REST      Web
```

Simulation lifecycle, and why the engine does not pretend to be kube-scheduler: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

<a id="run-it"></a>

## Quickstart

Requires Go 1.26+.

```bash
go run ./cmd/kairo serve
```

Open `http://localhost:8080`. The dashboard automatically loads and simulates the included production-risk demo.

Build a binary:

```bash
make build
./bin/kairo serve
```

## CLI

```bash
./bin/kairo plan \
  -cluster examples/cluster.yaml \
  -f examples/desired.yaml
```

Exit codes:

- `0`: SAFE or REVIEW
- `3`: BLOCK
- `1`: parsing/runtime error
- `2`: invalid CLI usage

Show what changed per object (replicas, images, resource requests/limits):

```bash
./bin/kairo plan -cluster examples/cluster.yaml -f examples/desired.yaml -explain
```

With `-json`, `-explain` adds a `changes[]` array (`kind`, `namespace`, `name`, `action` of created/changed/deleted, and `fields[]` of `field`/`old`/`new`). The REST API always includes `changes`.

Machine-readable output:

```bash
./bin/kairo plan -cluster examples/cluster.yaml -f examples/desired.yaml -json
```

### Rolling-update surge check

When a Deployment's pod template changes, `plan` also simulates the rollout peak: `maxSurge` extra pods (default 25%, rounded up) are placed on top of the steady-state placement. If they cannot be scheduled the finding `ROLLOUT_SURGE_UNSCHEDULABLE` is raised: `high` when `maxUnavailable` is 0 (the rollout can never finish), `medium` otherwise (it proceeds with reduced capacity). Verdict is at least `REVIEW`. `Recreate` strategy, replica-only changes and new Deployments are not rollouts and are not flagged.

### Removed / deprecated API versions

`plan` checks every desired object's `apiVersion` against a curated removal table (extensions/v1beta1, batch/v1beta1, policy/v1beta1, autoscaling/v2beta*, networking.k8s.io/v1beta1 and more). Use `-target-version` to choose the Kubernetes version the manifests must be valid on (default: newest known, 1.33):

```bash
./bin/kairo plan -cluster examples/cluster.yaml -f desired.yaml -target-version 1.25
```

`API_REMOVED` (critical, verdict `BLOCK`) means the API server rejects the manifest at that version; `API_DEPRECATED` (medium) means it still works but is scheduled for removal. The result carries `targetVersion`, `apiRemoved` and `apiDeprecated`.

### Node drain / upgrade simulation

```bash
./bin/kairo drain -cluster examples/drain-cluster.yaml -node worker-a        # one node
./bin/kairo drain -cluster snapshot.yaml -node pool-1,pool-2 -format json    # an upgrade wave
```

Simulates `kubectl drain`: DaemonSet and static pods are ignored; pods without a controller are reported as lost (`DRAIN_UNMANAGED_POD`); other pods are evicted and rescheduled (largest first) onto the nodes that remain, honouring requests, `nodeSelector`, taints and cordons (`DRAIN_UNSCHEDULABLE`). A PodDisruptionBudget that allows no disruption blocks the drain (`DRAIN_PDB_BLOCKED`); one that allows fewer than needed serializes it (`DRAIN_PDB_SERIALIZED`). Also flagged: workloads whose every replica is on the drained nodes (`DRAIN_ALL_REPLICAS`) and emptyDir data loss (`DRAIN_LOCAL_DATA`). Verdicts are `SAFE`, `REVIEW` or `BLOCK`; `-fail-on` works as in `plan` (exit 3).

### Consolidation / right-sizing simulation

```bash
./bin/kairo consolidate -cluster examples/consolidate-cluster.yaml
./bin/kairo consolidate -cluster snapshot.yaml -format json -node-hour-price 0.12 -currency USD
```

Bin-packs the existing controller-managed pods onto fewer nodes with the same placement rules as `drain` (requests, `nodeSelector`, taints, cordons, PodDisruptionBudgets) and reports which nodes could be emptied, the pods that would move, the node count before and after, the CPU, memory and GPU capacity reclaimed, and requested utilisation before and after. A node stays when it holds an unmanaged pod, a pod annotated `karpenter.sh/do-not-disrupt: "true"` or `cluster-autoscaler.kubernetes.io/safe-to-evict: "false"`, a pod that fits nowhere else, or when a PDB has no budget left; the last node is always kept. DaemonSet and static pods are ignored (they vanish with the node).

The plan is a deterministic greedy heuristic (emptiest node first, best-fit decreasing): achievable, not guaranteed minimal. Every result carries a `notModelled` list: pod/node affinity, topology spread, PersistentVolume topology and attach limits, observed usage (only requests are used, so this is not per-pod request right-sizing), max-pods and reservations, priority/preemption, node pools and autoscaler policies, and PDBs evolving over time.

### Disruption risk per node

```bash
./bin/kairo disruption -cluster examples/consolidate-cluster.yaml
./bin/kairo disruption -cluster snapshot.yaml -format json
```

Scores how disruptive removing each node would be, least disruptive first, so you can pick the node to drain or consolidate first. The score is a 100-point weighted sum and every result carries the weights: PodDisruptionBudget pressure (25), single-replica workloads (20), multi-replica workloads whose every pod is on the node (15), local state such as emptyDir disk, hostPath and PersistentVolumeClaims (15), pods with topology spread or required anti-affinity (10; detected, not evaluated) and the slowest declared probe startup budget (15). Each factor shows its points and the pods behind it. Hard blockers (a pod without a controller, `do-not-disrupt` or `safe-to-evict=false`, a node annotated `karpenter.sh/do-not-disrupt`) give the level `BLOCKED`. Startup time is read only from `startupProbe`/`readinessProbe`; pods without probes are listed under `unknowns` and are not scored, and nothing is defaulted. `removable` marks nodes `consolidate` can empty. The weights are judgement calls, labelled as such.

### Right-sizing what-if

```bash
./bin/kairo rightsize -cluster examples/rightsize-cluster.yaml -usage examples/usage.json -node-hour-price 0.2 -currency USD
```

You supply usage samples exported from your metrics system (`{"series":[{"namespace","workload","container","cpuCores":[...],"memoryBytes":[...]}]}`; `workload` is a pod, controller or Deployment name). For each container Kairo takes a percentile (default CPU p95, memory p99), adds an explicit margin (default +15% CPU, +20% memory), applies a floor (10m, 32 MiB) and rounds up; `-cpu-percentile`, `-memory-percentile`, `-cpu-margin`, `-memory-margin`, `-min-samples` (default 30) and `-confidence` change the model. The uncertainty band is a distribution-free confidence interval of the percentile (default 90%) computed from the order statistics: optimistic uses its lower bound, expected the observed percentile, conservative the upper bound. When there are too few samples to bound a side, the interval is reported as open (a peak-based memory percentile of 1 is always open above) instead of being invented. Each scenario rewrites the matched pods' requests and re-runs the consolidation engine, so the result shows requested CPU/memory, removable nodes and (with prices) the monthly cost for today, optimistic, expected and conservative requests. Series with fewer than `-min-samples` samples leave that resource unchanged, series that match no pod are reported as `unmatched`, and containers with no usage data are listed under `noUsageData`; nothing is defaulted. Notes flag samples above the recommendation (OOM risk), recommendations above the container limit, under-requested containers and idle (all-zero) series. NaN, infinite, negative or oversized input is rejected (400/422). Kairo never changes requests; apply them yourself, for example with in-place resize.

### Pool and zone loss

```bash
./bin/kairo resilience -cluster examples/spot-cluster.yaml
```

Reads `karpenter.sh/capacity-type` (or the EKS, GKE spot and AKS spot equivalents), `node.kubernetes.io/instance-type` and `topology.kubernetes.io/zone` from the nodes, reports how many instance types and zones each capacity type spans and the largest pool's share of its CPU, then simulates losing each spot (or unknown-capacity) pool and each zone at once. PodDisruptionBudgets are ignored on purpose: a cloud reclaim does not honour them. Findings: `RESILIENCE_LOSS_UNSCHEDULABLE`, `RESILIENCE_WORKLOAD_IN_ONE_POOL`, `RESILIENCE_POOL_CONCENTRATION` (one pool above 50% of a capacity type's CPU) and `RESILIENCE_FEW_INSTANCE_TYPES` (fewer than 3 spot types); the thresholds are judgement calls and are returned in `thresholds`. Nodes missing labels are listed under `unknowns` and grouped as `unknown`. Replacement capacity and interruption probability are not modelled.

### Cost estimates

`plan` and `consolidate` accept optional prices: `-node-hour-price`, `-gib-hour-price` and a `-currency` label (API: `prices: {nodeHourPrice, gibHourPrice, currency}`). They produce a `cost` object with a monthly delta over a fixed 730-hour month, negative for savings. For `consolidate` the node part is removed nodes times the node-hour price and the memory part is reclaimed GiB times the GiB-hour price. For `plan` the node part is the larger of the CPU and memory deltas as a proportional share of an average snapshot node, and the memory part prices the requested-memory delta. Use the GiB price only when memory is billed separately from the node, otherwise memory is counted twice. It is always labelled an estimate from your prices; Kairo makes no cloud pricing API calls, and with no prices there is no `cost` field.

### Quota and LimitRange admission checks

For each changed workload (and PVC), `plan` evaluates the ResourceQuota and LimitRange objects of its namespace, from the snapshot with the proposed manifests laid over them:

| Code | Meaning |
|---|---|
| `ADMISSION_LIMITRANGE_MAX` | a container or pod limit/request is above the LimitRange `max` (or has no limit while a `max` is set and no `default` supplies one); a PVC is above the claim `max` |
| `ADMISSION_LIMITRANGE_MIN` | a request or limit is below the `min` |
| `ADMISSION_LIMITRANGE_RATIO` | limit/request exceeds `maxLimitRequestRatio` |
| `ADMISSION_QUOTA_EXCEEDED` | projected namespace usage (`requests.cpu/memory`, `limits.cpu/memory`, `pods`, `requests.nvidia.com/gpu`) exceeds the quota and the change increased it |
| `ADMISSION_QUOTA_NO_REQUESTS` | a quota constrains requests/limits that the pods do not set, even after LimitRange defaults |

Defaults are applied the way the API server does: a missing request takes the explicit limit, then the LimitRange `defaultRequest`/`default`. These findings BLOCK (the API server rejects the pods) and replace the older `QUOTA_PRESSURE` check, which compared cluster-wide totals with a single namespace quota. Not modelled: scoped quotas (skipped), `count/*` object quotas, ephemeral storage, surge pods counting against quota.

## REST API

```bash
curl -s http://localhost:8080/healthz
curl -s http://localhost:8080/readyz
curl -s http://localhost:8080/api/v1/version
```

Request bodies are limited to 4 MiB (413 beyond that); the server enforces read-header (5s), read (10s), write (20s) and idle (60s) timeouts.

```bash
curl -s http://localhost:8080/api/v1/simulate \
  -H 'content-type: application/json' \
  -d @request.json
```

Request shape:

```json
{
  "clusterYaml": "apiVersion: v1\nkind: Node\n...",
  "desiredYaml": "apiVersion: apps/v1\nkind: Deployment\n...",
  "targetVersion": "1.29"
}
```

`targetVersion` and `prices` are optional. `POST /api/v1/consolidate` takes `{"clusterYaml": "...", "prices": {...}}` and returns the consolidation plan. `POST /api/v1/disruption` and `POST /api/v1/resilience` take `{"clusterYaml": "..."}`; `POST /api/v1/rightsize` takes `{"clusterYaml": "...", "usage": {"series": [...]}, "options": {...}, "prices": {...}}`. `POST /api/v1/drain` takes `{"clusterYaml": "...", "nodes": ["worker-a"]}` and returns the drain result (`verdict`, `pods[]`, `risks[]`, counters). Invalid input returns 400, unknown node, bad target version or invalid prices 422. The full contract is in [`docs/openapi.yaml`](docs/openapi.yaml); a test fails when a registered route or a response field is missing from it.

### Web console

The embedded console (`kairo serve`) has a **Simulate** page for the plan verdict and an **Explore** page for node drain, consolidation, disruption risk, right-sizing, pool loss, rollout surge, API removal (with a target-version selector) and the `plan -explain` change list, plus optional price inputs. Everything calls the same REST endpoints the CLI uses. Upload or drop a YAML file onto the active editor, press Ctrl/Cmd+Enter to run, and export the result as JSON or Markdown.

### Sign in

Set `KAIRO_API_TOKEN` and every `/api/*` request needs `Authorization: Bearer <token>`. The console shows a sign-in screen that explains where to find the token. The console itself, `/healthz`, `/readyz`, `/api/v1/version` and `/api/v1/auth/status` stay open so probes and load balancers keep working. Without the variable the API is open, which is the right default on localhost and nowhere else.

```bash
export KAIRO_API_TOKEN="$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')"
kairo serve
curl -H "Authorization: Bearer $KAIRO_API_TOKEN" localhost:8080/api/v1/examples
```

The token stays in the browser tab (`sessionStorage`) and is sent only to the instance you signed in to. Kairo speaks plain HTTP; put TLS in front of it before exposing it beyond a trusted network.

## Get a real cluster snapshot

For an initial snapshot, capture resources relevant to scheduling and change impact. Adapt the list to your environment and CRDs:

```bash
kubectl get nodes,pods,deployments,statefulsets,daemonsets,services,pvc,pdb,resourcequota,networkpolicy -A -o yaml > snapshot.json
```

`kubectl get ... -o yaml` returns a `List`; the current dependency-light reader focuses on individual objects or JSON arrays. A production collector should normalize Lists into objects before the simulation engine.

## Kubernetes

```bash
helm install kairo charts/kairo --namespace kairo --create-namespace
```

The chart generates an API token once, keeps it across upgrades and uninstalls (`helm.sh/resource-policy: keep`), and prints the commands to open the console and read the token:

```bash
kubectl -n kairo get secret kairo-auth -o jsonpath='{.data.token}' | base64 -d; echo
```

If a Setura GatewayClass exists in the cluster (`gateway.className`, default `setura`), the chart also creates a Gateway and HTTPRoute (`gateway.enabled: auto`). Set `gateway.hostnames` to route by name and `gateway.tls.enabled` with a certificate Secret for HTTPS, or use `ingress.enabled` instead. Otherwise reach it with `kubectl port-forward svc/kairo 8080:80`. Bring your own token with `auth.existingSecret`, or turn sign-in off with `auth.enabled=false` for a private instance.

Kairo never calls the Kubernetes API, so the pod runs with no service account token, a read-only root filesystem and all capabilities dropped. The image is built from the `Dockerfile` in this repo (`ghcr.io/zyvorai/kairo` is the default repository; set `image.repository` and `image.tag` for your own registry).

## Docker

```bash
docker build -t kairo:dev .
docker run --rm -p 8080:8080 kairo:dev
```

## Remote deploy

`scripts/deploy-remote.sh` cross-compiles locally, installs Kairo as a systemd service over SSH, opens the port, runs a smoke test and tells you how to read the token.

```bash
./scripts/deploy-remote.sh 212.8.248.187 sus --port 19615   # explicit port
./scripts/deploy-remote.sh 212.8.248.187 sus                # reuse .deploy-last, else a random port 18000-28999
./scripts/deploy-remote.sh host user --binary ./bin/kairo   # install a prebuilt linux binary, no Go needed
```

| Flag | Effect |
|---|---|
| `--port N` | Listen port (also `KAIRO_PORT`) |
| `--binary F` | Install this prebuilt linux binary instead of building |
| `--no-auth` | Do not generate a token; the console and API are open to anyone who can reach the port |
| `--print-token` | Print the token at the end instead of only the command that reads it |
| `--skip-smoke` | Skip `scripts/smoke-remote.sh` |
| `--uninstall` | Remove the service, binary and `/etc/kairo` |

The token lives in `/etc/kairo/kairo.env` (mode 640, root). Read it with:

```bash
ssh my-user@my-host "sudo grep KAIRO_API_TOKEN /etc/kairo/kairo.env | cut -d= -f2"
```

```bash
KAIRO_URL=http://my-host:19615 KAIRO_TOKEN=... ./scripts/smoke-remote.sh   # token only if the server has one
```

## Development

```bash
make check
make test-e2e
```

Repository layout:

```text
cmd/kairo/             CLI + server entry point
internal/api/          REST API
internal/sim/          parser + deterministic simulation engine
internal/web/static/   embedded product dashboard
examples/              demo cluster + proposed manifests
docs/                  architecture and security notes
scripts/               integration smoke test
.github/workflows/     CI
```

## Architecture direction

The core is deliberately small enough to extend. Production-grade follow-on adapters can add:

- Kubernetes discovery/collector and informer snapshots.
- Native kube-scheduler framework integration.
- Admission webhook dry-run replay.
- Cilium/PacketWolf observed-flow replay.
- CSI/storage topology and snapshot checks.
- GPU/NVLink/MIG topology modelling.
- KubeVirt migration/topology checks.
- GitHub/GitLab PR checks and Argo CD/Flux gates.
- Historical twins, drift and multi-cluster simulations.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Maturity

> Kairo is a pre-production decision aid, not a replacement for Kubernetes admission, the real scheduler, policy engines or progressive delivery. The in-repo YAML reader supports the common Kubernetes manifest subset and JSON; advanced YAML anchors/tags are intentionally not supported in this dependency-free release.

The engine does not yet execute scheduler framework plugins, topology spread, affinity/anti-affinity, taints/tolerations, CSI topology, device plugins, webhooks or controller reconciliation; those are extension points ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

---

## Part of the Zyvor stack

| Product | Role next to Kairo |
|---|---|
| **Kairo** | Kubernetes change intelligence: capacity simulation, risk checks, deployment verdict |
| **[Zorvia](https://github.com/zyvorai/zyvor-zorvia)** | Pairs with Kairo: Kairo models KubeVirt `VirtualMachine` requests, so VM changes get the same preflight |
| **[Janus](https://github.com/zyvorai/janus)** | Pairs with Kairo: a full GPU scheduling simulator (MIG, topology, gang jobs) where Kairo models `nvidia.com/gpu` capacity only |
| **[Haven](https://github.com/zyvorai/zyvor-haven)** | Pairs with Kairo on the same private-cloud clusters: Keycloak + HA Postgres as one identity plane |

→ [zyvor.dev](https://zyvor.dev)

---

## Support

A 30-day trial is available on request from sales@zyvor.dev (a paid evaluation Order at no charge); production and any other use needs a paid Order under the Zyvor Production Licence v2.0. If it helps you, you can donate any amount you like: <https://rzp.io/rzp/utwdYh3>. A donation is voluntary and supports development and maintenance. It is not a purchase: it buys no support, SLA, features, priority or license, and it is not tax-deductible (Zyvor AI Labs Private Limited is a company, not a charity). Support contracts are separate: [sales@zyvor.dev](mailto:sales@zyvor.dev).

## License

**Free, with no order** ([Kairo Free Use Addendum](FREE-USE-ADDENDUM.md)): evaluate on any number of nodes for 60 days (no production use), or run up to 3 nodes, production included. This applies where other text here says a paid order is needed.

Kairo is source-available under the **[Zyvor Production Licence v2.0](LICENSE)** (SPDX `LicenseRef-Zyvor-Production-2.0`, also in [LICENSES/](LICENSES/LicenseRef-Zyvor-Production-2.0.txt); see [NOTICE](NOTICE)). A 30-day trial is available on request from sales@zyvor.dev (a paid evaluation Order at no charge); production and any other use needs a paid Order under the Zyvor Production Licence v2.0. Production use needs a commercial license from Zyvor AI Labs Private Limited: [zyvor.dev/buy](https://zyvor.dev/buy) · [sales@zyvor.dev](mailto:sales@zyvor.dev). A 30-day trial key is available for production evaluation.

**Price:** INR 49,999 per cluster per year incl. 18% GST in India; US$504 per cluster per year excl. tax elsewhere. Buy: [zyvor.dev/buy](https://zyvor.dev/buy). Orders of USD 5,000 or more and quotes are invoiced in USD through Skydo.

**Zyvor Enterprise** adds what production teams ask for: supported releases, deployment and upgrade guidance, priority incident triage, a named technical contact and 24x7 critical intake. Production support, SLAs, and Zyvor Enterprise products are licensed separately. Plans and terms: [docs/SUBSCRIPTION-MODEL.md](docs/SUBSCRIPTION-MODEL.md) · [Pricing](https://zyvor.dev/pricing?utm_source=github&utm_medium=kairo&utm_campaign=readme_license) · [sales@zyvor.dev](mailto:sales@zyvor.dev).

Contributions: [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately per [SECURITY.md](SECURITY.md).

---

<div align="center">

### Put a verdict on every change before it ships

[![Book a demo](https://img.shields.io/badge/Book_a_demo-0071e3?style=for-the-badge)](https://zyvor.dev/schedule?utm_source=github&utm_medium=kairo&utm_campaign=readme_footer)
[![30-day PoC](https://img.shields.io/badge/Start_a_30--day_PoC-000000?style=for-the-badge)](https://zyvor.dev/poc?utm_source=github&utm_medium=kairo&utm_campaign=readme_footer)
[![Pricing](https://img.shields.io/badge/Pricing-1d1d1f?style=for-the-badge)](https://zyvor.dev/pricing?utm_source=github&utm_medium=kairo&utm_campaign=readme_footer)
[![Contact sales](https://img.shields.io/badge/Contact_sales-7d7aff?style=for-the-badge)](mailto:sales@zyvor.dev?subject=Kairo)
[![Star on GitHub](https://img.shields.io/github/stars/zyvorai/kairo?style=for-the-badge&logo=github&label=Star&color=2997ff)](https://github.com/zyvorai/kairo)

</div>
