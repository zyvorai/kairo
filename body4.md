CI on main has been red since #14/#15 (both merged while checks were still queued). Two real causes:

1. **`test` job**: `scripts/test-e2e.sh` greps the console HTML for the old tagline ("Know before") and `id="explore"`. The redesign changed both. Now it checks `<title>Kairo` and `data-view="explore"`.
2. **`kind-e2e` job**: `helm install` failed on a cluster with no Gateway API CRDs, because `lookup` of a `GatewayClass` errors when the API group does not exist. That is a real chart bug, not just a CI problem: the chart would not install on a plain cluster. The helper now checks `.Capabilities.APIVersions.Has` first.

Also adds sign-in to the e2e script (auth status, 401 without the token and with a wrong one, 200 with the right one, console open).

## Verified
- `bash scripts/test-e2e.sh` passes locally end to end, including the new auth section.
- `helm template` renders no Gateway without the CRD, and renders one with `--api-versions gateway.networking.k8s.io/v1/GatewayClass`.

## Not verified
- The `kind-e2e` job itself, until it runs on this PR.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
