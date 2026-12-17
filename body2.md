Follow-up to #14: a graphics pass on the console.

- Live **dial gauge** for the blast radius (SAFE/REVIEW/BLOCK zones, animated needle, count-up)
- Findings **severity strip** (high / medium / low)
- **Cluster map** in the hero
- **Pod tiles** for node drains, **CPU and memory bars per node** for consolidation, **risk bars per node** for disruption
- Animated **pipeline diagram** on About, idle-gauge empty state, scroll reveal
- Everything respects `prefers-reduced-motion`; README and site screenshots retaken

## Verified
- `go vet` and `go test ./...` pass; the HTML-escaping test allowlist gained the new helpers (all numeric or escaped).
- Viewed in Chrome (dark and light), no console errors.

## Not verified
- #14 was merged while its checks were still queued, so the new `chart` and `kind-e2e` jobs had not run yet. This PR's run will be their first.
- Mobile layout of the new visuals was not checked.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
