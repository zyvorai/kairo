// Copyright 2026 Zyvor AI Labs · https://zyvor.dev
// SPDX-License-Identifier: LicenseRef-Zyvor-Production-2.0

import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import FeatureHighlights from '@site/src/components/FeatureHighlights';
import Reveal from '@site/src/components/Reveal';

import styles from './index.module.css';

function HomepageHeader() {
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <div className={clsx(styles.heroGridSingle, 'text--center')}>
          <img className={styles.heroMark} src="/kairo/img/kairo-mark.svg" alt="" width="72" height="72" />
          <Heading as="h1" className="hero__title">
            Know the blast radius.
            <br />
            <span className={styles.gradient}>Before you deploy.</span>
          </Heading>
          <p className="hero__subtitle">
            Compare a cluster snapshot with a proposed change. Kairo
            simulates placement, drains, rollouts and cost, then returns
            SAFE, REVIEW or BLOCK. Deterministic, offline, one Go binary.
          </p>
          <div className={styles.buttons}>
            <Link
              className="button button--secondary button--lg"
              to="https://github.com/zyvorai/kairo#run-it">
              Run it in one command
            </Link>
            <Link
              className="button button--outline button--lg button--secondary"
              to="https://github.com/zyvorai/kairo">
              View on GitHub
            </Link>
          </div>
          <img
            className={styles.shot}
            src="/kairo/img/console-dark.jpg"
            alt="The Kairo console showing a BLOCK verdict with its findings"
            width="1200"
            loading="eager"
          />
        </div>
      </div>
    </header>
  );
}

function Deploy() {
  return (
    <section className={styles.problem}>
      <div className="container">
        <Reveal className="row">
          <div className="col col--8 col--offset-2 text--center">
            <Heading as="h2" className={styles.sectionHeading}>
              One command to a server.
            </Heading>
            <p>
              <code>./scripts/deploy-remote.sh my-host my-user</code> installs
              Kairo as a systemd service, opens the port, runs a smoke test
              and generates an API token on the host. The console asks for
              it at sign-in and tells you the one line that reads it.
              Redeploys keep the token.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ProblemStatement() {
  return (
    <section className={styles.problem}>
      <div className="container">
        <Reveal className="row">
          <div className="col col--8 col--offset-2 text--center">
            <Heading as="h2" className={styles.sectionHeading}>
              A pre-production decision aid
            </Heading>
            <p>
              Kairo models node allocatable CPU/memory/GPU capacity, existing
              bound Pod requests, and runs a greedy pod-fit simulation
              against your proposed change — flagging PVC shrinks,
              NetworkPolicy/CiliumNetworkPolicy changes, strict
              PodDisruptionBudget conflicts, and ResourceQuota pressure
              before you apply anything.
            </p>
            <p>
              It's explicit about its own limits: Kairo is a decision aid,
              not a replacement for Kubernetes admission, the real
              scheduler, policy engines, or progressive delivery. The
              dependency-free YAML reader supports the common manifest
              subset and JSON; advanced YAML anchors/tags aren't supported
              in this release.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function TrustBand() {
  return (
    <section className={styles.trust}>
      <div className="container">
        <Reveal className={styles.trustGrid}>
          <div>
            <Heading as="h3" className={styles.sectionHeading}>
              Small on purpose
            </Heading>
            <p>
              Source-available, one Go binary, no external dependencies for the
              simulation engine itself. Docker image, health endpoint,
              GitHub Actions CI, and unit/integration tests are all part of
              this release.
            </p>
            <Link to="/docs/ARCHITECTURE">Read the architecture direction →</Link>
          </div>
          <div className={styles.trustBadges}>
            <img
              src="https://img.shields.io/badge/license-Zyvor_Production_2.0-1d1d1f.svg"
              alt="Zyvor Production Licence v2.0"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function EnterpriseCTA() {
  return (
    <section className={styles.enterprise}>
      <div className="container text--center">
        <Reveal>
          <Heading as="h2" className={styles.sectionHeading}>
            Need production support or SLAs?
          </Heading>
          <p className={styles.enterpriseCopy}>
            Kairo is source-available under the Zyvor Production Licence v2.0: a commercial license is required to run it beyond the free grants of the Free Use Addendum. Zyvor Enterprise adds
            production support, SLAs, and additional products for teams
            that need them.
          </p>
          <Link
            className="button button--primary button--lg"
            to="mailto:sales@zyvor.dev">
            Contact sales@zyvor.dev
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  return (
    <Layout
      title="Kairo — Kubernetes change-intelligence engine"
      description="Know the blast radius before you deploy. A Kubernetes change-intelligence engine: capacity simulation, blast-radius scoring, and a SAFE/REVIEW/BLOCK verdict.">
      <HomepageHeader />
      <main>
        <ProblemStatement />
        <Deploy />
        <Reveal>
          <FeatureHighlights />
        </Reveal>
        <TrustBand />
        <EnterpriseCTA />
      </main>
    </Layout>
  );
}
