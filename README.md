<div align="center">

<img src="docs/assets/hero.svg" width="100%" alt="Kairo: know the blast radius before you deploy. A Kubernetes change-impact simulator.">

<p align="center"><b>Find out what a change would break while it is still a file.</b></p>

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

<table>
<tr>
<td width="50%" valign="top">

**Placement simulation**<br>
Greedy pod-fit against allocatable CPU, memory and GPU, with cordons, taints, `nodeSelector` and HPA worst case.

</td>
<td width="50%" valign="top">

**Change risks**<br>
PVC shrink, network policy changes, strict PDBs, new security findings and exposure, removed API versions.

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Admission checks**<br>
ResourceQuota and LimitRange findings before apply.

</td>
<td width="50%" valign="top">

**Drain and consolidation**<br>
Which drains are blocked, which nodes could be emptied, and an optional cost estimate from your prices.

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Right-sizing and resilience**<br>
Requests from your usage samples; spot pool and zone loss.

</td>
<td width="50%" valign="top">

**CI gate**<br>
`kairo plan` with text, JSON or Markdown output, `-fail-on`, and exit code 3 on BLOCK.

</td>
</tr>
<tr>
<td colspan="2" valign="top">

**Offline**<br>
Kairo never calls the Kubernetes API; set `KAIRO_API_TOKEN` to require sign-in. [Sign in](docs/GUIDE.md#sign-in)

</td>
</tr>
</table>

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

## Licence

**Free** on up to 3 nodes for your own use, production included.\
**Free to evaluate** for 60 days on any number of nodes (not for production).\
**Anything else** needs a paid order: [pricing](https://zyvor.dev/pricing) · sales@zyvor.dev

Source-available under the [Zyvor Production Licence v2.0](LICENSE) with the
[Free Use Addendum](FREE-USE-ADDENDUM.md). Those files are the terms; this is a summary.
Earlier releases keep the licence they shipped with.

A 30-day trial key is available from sales@zyvor.dev.

Contributions: [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately per [SECURITY.md](SECURITY.md).
