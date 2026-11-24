---
id: 01M7X9NM2ZC0H511T1K4ENCP33
title: Separate session-scoped and global customization entry points
status: proposed
scope: direction
thread: agent-customizations
decidedAt: 2026-11-10T16:35:18.068Z
recordedAt: 2026-11-20T20:16:52.319Z
question: How should people distinguish customizations relevant to the active session from the full
  customization catalog?
options:
  - id: single
    label: One global entry point for both scopes
    disposition: rejected
  - id: separate
    label: A session-scoped panel plus a global customization surface
    prototype: customizations-v12
    disposition: chosen
because:
  - text: Separating session-specific choices from global management makes each entry point scope
      clearer.
    basis: cited
    relation: supports
    evidence:
      - 01M7X9NM2QVV7TXDQ15GEB44QV
roles:
  decider:
    - product-designer
  proposer: []
  contributors: []
  dissent: []
affects:
  - prototype: customizations-v12
actor:
  kind: agent
  person: product-designer
  name: Copilot
  via: cli
  trust: attested
confirmation: unconfirmed
visibility: team
---

Retrospective proposal from the original design direction. Not yet confirmed in Sprue.
