---
id: 01M7X9NM3KJWNX7ECCJ6AYKVBK
title: Offer a one-click install path with advanced choices available
status: proposed
scope: choice
thread: agent-customizations
decidedAt: 2026-11-17T20:01:01.619Z
recordedAt: 2026-11-20T20:16:52.339Z
question: How should the install action balance a common path and scope control?
options:
  - id: single-dialog
    label: Send every install through the full configuration dialog
    disposition: rejected
  - id: split-action
    label: A one-click Copilot user-level path plus a split-button for advanced choices
    prototype: customizations-v16-table
    disposition: chosen
because:
  - text: A direct happy path reduces steps for the common install while preserving a route to more
      detailed scope and agent choices.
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

The question of which customization types support workspace-level installation remained open in the original exploration and is not resolved by this record.
