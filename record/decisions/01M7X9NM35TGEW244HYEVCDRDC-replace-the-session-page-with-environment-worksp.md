---
id: 01M7X9NM35TGEW244HYEVCDRDC
title: Replace the session page with environment, workspace, and agent pickers
status: proposed
scope: direction
thread: agent-customizations
decidedAt: 2026-11-17T17:45:18.046Z
recordedAt: 2026-11-20T20:16:52.325Z
question: How should people move between customization scopes?
options:
  - id: session-page
    label: A session picker and separate session page
    disposition: rejected
  - id: scope-pickers
    label: Individual environment, workspace, and agent pickers
    prototype: customizations-v15-scope-filters
    disposition: chosen
because:
  - text: Separate scope selectors expose the dimensions that determine which customizations are
      available.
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
  - prototype: customizations-v15-scope-filters
actor:
  kind: agent
  person: product-designer
  name: Copilot
  via: cli
  trust: attested
confirmation: unconfirmed
visibility: team
---

Backfilled from a direct request to explore scope pickers instead of a session page.
