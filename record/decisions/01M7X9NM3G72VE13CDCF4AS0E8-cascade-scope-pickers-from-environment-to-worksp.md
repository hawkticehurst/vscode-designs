---
id: 01M7X9NM3G72VE13CDCF4AS0E8
title: Cascade scope pickers from environment to workspace to agent
status: proposed
scope: choice
thread: agent-customizations
decidedAt: 2026-11-17T19:14:00.113Z
recordedAt: 2026-11-20T20:16:52.336Z
question: How should picker options depend on one another?
options:
  - id: independent
    label: Independent scope pickers
    disposition: rejected
  - id: cascading
    label: Environment filters workspaces; workspace filters agents
    prototype: customizations-v16-table
    disposition: chosen
because:
  - text: Available workspaces depend on environment, and available agents depend on workspace, so
      downstream choices should be filtered by upstream context.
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
  - prototype: customizations-v16-table
actor:
  kind: agent
  person: product-designer
  name: Copilot
  via: cli
  trust: attested
confirmation: unconfirmed
visibility: team
---

The intended order is Environment, then Workspace, then Agent.
