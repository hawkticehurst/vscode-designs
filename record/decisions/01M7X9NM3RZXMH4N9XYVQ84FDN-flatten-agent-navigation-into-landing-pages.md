---
id: 01M7X9NM3RZXMH4N9XYVQ84FDN
title: Flatten agent navigation into landing pages
status: proposed
scope: choice
thread: agent-customizations
decidedAt: 2026-11-18T21:18:31.338Z
recordedAt: 2026-11-20T20:16:52.344Z
question: How should an agent customization page be reached?
options:
  - id: nested-nav
    label: Show all page types directly in the main navigation
    disposition: rejected
  - id: landing-pages
    label: Show each agent as one top-level item that opens a page of its subpages
    prototype: customizations-v19-manage-tables
    disposition: chosen
because:
  - text: Landing pages keep the top-level list compact while preserving access to each table-based
      subpage.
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
  - prototype: customizations-v19-manage-tables
actor:
  kind: agent
  person: product-designer
  name: Copilot
  via: cli
  trust: attested
confirmation: unconfirmed
visibility: team
---

This is a retrospective proposal from a direct design instruction.
