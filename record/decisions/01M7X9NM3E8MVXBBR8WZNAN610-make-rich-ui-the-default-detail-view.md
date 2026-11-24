---
id: 01M7X9NM3E8MVXBBR8WZNAN610
title: Make rich UI the default detail view
status: proposed
scope: choice
thread: agent-customizations
decidedAt: 2026-11-17T18:41:11.552Z
recordedAt: 2026-11-20T20:16:52.334Z
question: Which representation should the resizable detail panel show first?
options:
  - id: editor-default
    label: Editor view by default
    disposition: rejected
  - id: rich-default
    label: Rich UI by default, with an editor alternative
    prototype: customizations-v16-table
    disposition: chosen
because:
  - text: The rich representation was preferred for the default view while retaining an explicit way to
      switch to the editor.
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

This records the requested default and alternate, not the implementation status of every detail view.
