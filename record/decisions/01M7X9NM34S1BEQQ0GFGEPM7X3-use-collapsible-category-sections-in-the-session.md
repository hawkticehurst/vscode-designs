---
id: 01M7X9NM34S1BEQQ0GFGEPM7X3
title: Use collapsible category sections in the session panel
status: proposed
scope: choice
thread: agent-customizations
decidedAt: 2026-11-10T20:48:09.706Z
recordedAt: 2026-11-20T20:16:52.324Z
question: Should the session panel show customization categories as a flat list or collapsible sections?
options:
  - id: flat
    label: Flat category lists
    disposition: rejected
  - id: accordion
    label: Collapsible Plugins and MCP Servers sections
    prototype: customizations-v13-session-accordions
    disposition: chosen
because:
  - text: The designer chose the accordion alternative and removed the flat alternative after correcting
      which variant showed each treatment.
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
  - prototype: customizations-v13-session-accordions
actor:
  kind: agent
  person: product-designer
  name: Copilot
  via: cli
  trust: attested
confirmation: unconfirmed
visibility: team
---

The surviving prototype is the accordion treatment. This backfill does not reproduce the feedback discussion that preceded it.
