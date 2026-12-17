// Copyright 2026 Zyvor AI Labs · https://zyvor.dev
// SPDX-License-Identifier: LicenseRef-Zyvor-Production-2.0

package api

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func call(t *testing.T, s Server, method, path, authz string) *httptest.ResponseRecorder {
	t.Helper()
	s.Web = http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("console")) })
	req := httptest.NewRequest(method, path, strings.NewReader("{}"))
	if authz != "" {
		req.Header.Set("Authorization", authz)
	}
	w := httptest.NewRecorder()
	s.Handler().ServeHTTP(w, req)
	return w
}

func TestNoTokenLeavesTheAPIOpen(t *testing.T) {
	s := Server{}
	if w := call(t, s, "GET", "/api/v1/examples", ""); w.Code != 200 {
		t.Fatalf("open server: %d", w.Code)
	}
	if w := call(t, s, "GET", "/api/v1/auth/status", ""); !strings.Contains(w.Body.String(), `"auth_required":false`) {
		t.Fatalf("status: %s", w.Body)
	}
}

func TestTokenGuardsTheAPIButNotTheConsoleOrProbes(t *testing.T) {
	s := Server{Token: "s3cret-token"}
	for _, p := range []string{"/", "/app.js", "/healthz", "/readyz", "/api/v1/version", "/api/v1/auth/status"} {
		if w := call(t, s, "GET", p, ""); w.Code != 200 {
			t.Errorf("%s should stay open, got %d", p, w.Code)
		}
	}
	for _, p := range []string{"/api/v1/examples", "/api/v1/simulate", "/api/v1/auth/check"} {
		m := "GET"
		if p != "/api/v1/examples" {
			m = "POST"
		}
		w := call(t, s, m, p, "")
		if w.Code != 401 || !strings.Contains(w.Header().Get("WWW-Authenticate"), "Bearer") {
			t.Errorf("%s without a token: %d", p, w.Code)
		}
	}
	if w := call(t, s, "GET", "/api/v1/auth/status", ""); !strings.Contains(w.Body.String(), `"auth_required":true`) {
		t.Fatalf("status: %s", w.Body)
	}
}

func TestTokenMatching(t *testing.T) {
	s := Server{Token: "s3cret-token"}
	cases := []struct {
		authz string
		want  int
	}{
		{"Bearer s3cret-token", 204},
		{"bearer s3cret-token", 204},
		{"Bearer  s3cret-token ", 204},
		{"Bearer s3cret-toke", 401},
		{"Bearer s3cret-token-and-more", 401},
		{"Bearer ", 401},
		{"s3cret-token", 401},
		{"Basic czNjcmV0LXRva2Vu", 401},
		{"", 401},
	}
	for _, c := range cases {
		if w := call(t, s, "POST", "/api/v1/auth/check", c.authz); w.Code != c.want {
			t.Errorf("%q: got %d want %d", c.authz, w.Code, c.want)
		}
	}
}
