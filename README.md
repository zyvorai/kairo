<div align="center">

<img src="docs/assets/hero.svg" width="100%" alt="Kairo: know the blast radius before you deploy. A Kubernetes change-impact simulator.">

[![CI](https://github.com/zyvorai/kairo/actions/workflows/ci.yml/badge.svg)](https://github.com/zyvorai/kairo/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/zyvorai/kairo?label=release&color=0071e3)](https://github.com/zyvorai/kairo/releases)
[![License: Zyvor Production Licence v2.0](https://img.shields.io/badge/license-Zyvor_Production_Licence_v2.0-0071e3)](LICENSE)

[Quickstart](#quickstart) &nbsp;·&nbsp; [Guide](docs/GUIDE.md) &nbsp;·&nbsp; [API](docs/openapi.yaml) &nbsp;·&nbsp; [Architecture](docs/ARCHITECTURE.md) &nbsp;·&nbsp; [Client overview (PDF)](docs/Kairo-Client-Overview.pdf)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/ux/console-dark.jpg">
  <img alt="The Kairo console: a BLOCK verdict with the findings behind it." src="docs/ux/console-light.jpg">
</picture>

Compare a cluster snapshot with a proposed change. Kairo simulates placement, drains, rollouts and cost, then returns **SAFE**, **REVIEW** or **BLOCK**. Deterministic, offline, one Go binary.

<a id="run-it"></a>

## Quickstart

Building from source requires Go 1.26+. Prebuilt binaries for Linux, macOS and Windows are on the [releases page](https://github.com/zyvorai/kairo/releases/latest).

```bash
git clone https://github.com/zyvorai/kairo.git
cd kairo
go run ./cmd/kairo serve        # open http://localhost:8080
```

The dashboard loads and simulates the included production-risk demo. On the command line:

```bash
make build
./bin/kairo plan -cluster examples/cluster.yaml -f examples/desired.yaml   # exits 3 on BLOCK
```

Kubernetes, Docker and a systemd deploy over SSH: [Guide](docs/GUIDE.md#kubernetes).

## What you get

| Feature | What it does |
|---|---|
| **Placement simulation** | Greedy pod-fit against allocatable CPU, memory and GPU, with cordons, taints, `nodeSelector` and HPA worst case. |
| **Change risks** | PVC shrink, network policy changes, strict PDBs, new security findings and exposure, removed API versions. |
| **Admission checks** | ResourceQuota and LimitRange findings before apply. |
| **Drain and consolidation** | Which drains are blocked, which nodes could be emptied, and an optional cost estimate from your prices. |
| **Right-sizing and resilience** | Requests from your usage samples; spot pool and zone loss. |
| **CI gate** | `kairo plan` with text, JSON or Markdown output, `-fail-on`, and exit code 3 on BLOCK. |
| **Offline** | Kairo never calls the Kubernetes API; set `KAIRO_API_TOKEN` to require sign-in. [Sign in](docs/GUIDE.md#sign-in) |

<a id="what-works-in-this-release"></a>

## How it works

![Snapshot in; verdict out](docs/ux/readme-how-it-works.jpg)

## Documentation

| Topic | Pages |
|---|---|
| Use | [Guide](docs/GUIDE.md) · [Commands](docs/GUIDE.md#cli) |
| Reference | [OpenAPI](docs/openapi.yaml) · [Architecture](docs/ARCHITECTURE.md) |
| Run it | [Kubernetes](docs/GUIDE.md#kubernetes) · [Remote deploy](docs/GUIDE.md#remote-deploy) |
| Project | [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) |

## Maturity

> Kairo is a pre-production decision aid, not a replacement for Kubernetes admission, the real scheduler, policy engines or progressive delivery. The in-repo YAML reader supports the common Kubernetes manifest subset and JSON; advanced YAML anchors/tags are intentionally not supported in this dependency-free release.

The engine does not yet execute scheduler framework plugins, topology spread, affinity/anti-affinity, CSI topology, device plugins, webhooks or controller reconciliation; those are extension points ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

## Support

Under the [Free Use Addendum](FREE-USE-ADDENDUM.md), evaluation is free for 60 days on any number of nodes (no production use), and use on up to 3 nodes for your own internal operations, production included, is free; beyond that a paid Order is needed. If it helps you, you can donate any amount you like: <https://rzp.io/rzp/utwdYh3>. A donation is voluntary and supports development and maintenance. It is not a purchase: it buys no support, SLA, features, priority or license, and it is not tax-deductible (Zyvor AI Labs Private Limited is a company, not a charity). Support contracts are separate: [sales@zyvor.dev](mailto:sales@zyvor.dev).

## License

**Free, with no order** ([Kairo Free Use Addendum](FREE-USE-ADDENDUM.md)): evaluate on any number of nodes for 60 days (no production use), or run up to 3 nodes, production included. This applies where other text here says a paid order is needed.

Kairo is source-available under the **[Zyvor Production Licence v2.0](LICENSE)** (SPDX `LicenseRef-Zyvor-Production-2.0`, also in [LICENSES/](LICENSES/LicenseRef-Zyvor-Production-2.0.txt); see [NOTICE](NOTICE)). Under the [Free Use Addendum](FREE-USE-ADDENDUM.md), evaluation is free for 60 days on any number of nodes (no production use), and use on up to 3 nodes for your own internal operations, production included, is free; beyond that a paid Order is needed. Production use beyond 3 nodes (see the [Free Use Addendum](FREE-USE-ADDENDUM.md)) needs a commercial license from Zyvor AI Labs Private Limited: [zyvor.dev/buy](https://zyvor.dev/buy) · [sales@zyvor.dev](mailto:sales@zyvor.dev). A 30-day trial key is available for production evaluation.

**Price:** INR 49,999 per cluster per year incl. 18% GST in India; US$504 per cluster per year excl. tax elsewhere. Buy: [zyvor.dev/buy](https://zyvor.dev/buy). Orders of USD 5,000 or more and quotes are invoiced in USD through Skydo.

**Zyvor Enterprise** adds what production teams ask for: supported releases, deployment and upgrade guidance, priority incident triage, a named technical contact and 24x7 critical intake. Production support, SLAs, and Zyvor Enterprise products are licensed separately. Plans and terms: [docs/SUBSCRIPTION-MODEL.md](docs/SUBSCRIPTION-MODEL.md) · [Pricing](https://zyvor.dev/pricing?utm_source=github&utm_medium=kairo&utm_campaign=readme_license) · [sales@zyvor.dev](mailto:sales@zyvor.dev).

Contributions: [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately per [SECURITY.md](SECURITY.md).
