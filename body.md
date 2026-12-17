## What

Same playbook as Kubeflight: sign-in, a redesigned console with its own logo, a safer remote deploy, a refreshed README/site/graphics, and a Helm chart.

- **Sign-in**: `KAIRO_API_TOKEN` guards `/api/*` with a bearer token (constant-time compare). Console, probes, `/api/v1/version` and `/api/v1/auth/status` stay open; `POST /api/v1/auth/check` validates a token. Unset = open, as before. Documented in `openapi.yaml`.
- **Console**: dark by default with a light mode, the Kairo mark, a sign-in screen that says where to find the token, Simulate / Explore / About, YAML upload, fail-on gate, JSON/Markdown/print export.
- **Deploy**: `deploy-remote.sh` generates the token on the host and keeps it across redeploys; new `--binary`, `--no-auth`, `--print-token`; `accept-new` host-key checking. `smoke-remote.sh` sends the token and checks the API refuses requests without one.
- **Helm chart** `charts/kairo`: generated and kept token Secret, Setura Gateway/HTTPRoute (TLS optional) or Ingress, hardened pod, PDB.
- **Docs**: Apple-style README, Docusaurus home, re-rendered hero/social/capability cards, changelog.

## Verified

- `go vet` and `go test ./...` pass (new auth tests, OpenAPI route check, web tests).
- Console checked in Chrome, dark and light, no console errors; site builds and renders.
- `deploy-remote.sh` run end to end against a real host; token kept across a redeploy (same fingerprint, mode 640).
- `helm lint` and `helm template` (gateway, TLS, auth off) pass; the image runs with the chart's pod restrictions and answers 401/200 as expected.

## Not verified

- The `chart` and `kind-e2e` CI jobs are new and have not run before this PR.
- No browser test typed a token into the sign-in form (API-level auth is tested).
- No image is published to `ghcr.io/zyvorai/kairo` yet (no release workflow); the chart needs `image.repository` until there is one.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
