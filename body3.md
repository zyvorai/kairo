Found while testing Kairo in Chrome at a 390px width.

- The Simulate page was 515px wide on a 390px screen (the hero orbit forced sideways scroll), and the dial, verdict and gate badge were squeezed side by side.
- Fix: smaller orbit on phones, `overflow-x: clip`, the verdict header stacks, tighter top bar.

## Verified
- Page width equals viewport width on Simulate, Explore and About at 390px (device emulation); screenshot checked. `go test ./internal/web` passes.

## Also tested (no changes needed)
Sign-in in real Chrome over a localhost tunnel: a wrong token is rejected with a message, the right one enters the console, the token lives in `sessionStorage` only, all eight Explore views run, and a token that stops being valid sends the user back to the sign-in screen. No console errors.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
