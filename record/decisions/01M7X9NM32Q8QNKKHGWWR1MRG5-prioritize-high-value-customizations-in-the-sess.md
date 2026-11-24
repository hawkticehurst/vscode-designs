---
id: 01M7X9NM32Q8QNKKHGWWR1MRG5
title: Prioritize high-value customizations in the session panel
status: proposed
scope: direction
thread: agent-customizations
decidedAt: 2026-11-10T18:18:00.249Z
recordedAt: 2026-11-20T20:16:52.322Z
question: What belongs in the scoped session panel versus global management?
options:
  - id: everything
    label: The full customization catalog
    disposition: rejected
  - id: session-relevant
    label: Session-relevant Plugins, MCPs, and Connectors
    prototype: customizations-v12
    disposition: chosen
because:
  - text: Keeping high-value items in the active-session view makes the panel useful for session work
      while the global surface handles the complete catalog.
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

This captures the intended division of responsibility, not a claim that other customization types are unimportant.
