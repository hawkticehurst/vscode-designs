---
id: 01M7X9NM3DNV7KQWNW4RDYKQEA
title: Use tables with a resizable detail panel for global browsing
status: proposed
scope: direction
thread: agent-customizations
decidedAt: 2026-11-17T17:56:01.838Z
recordedAt: 2026-11-20T20:16:52.333Z
question: How should people browse many customizations and inspect one item?
options:
  - id: tree-page
    label: Tree view with full-page detail navigation
    disposition: rejected
  - id: table-panel
    label: Table pages with a resizable right-side detail panel
    prototype: customizations-v16-table
    disposition: chosen
because:
  - text: Tables support scanning and comparison; a resizable detail panel keeps the list in view while
      inspecting an item.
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

The panel was requested to follow an existing settings-detail pattern. No additional product behavior is inferred beyond the prototype.
