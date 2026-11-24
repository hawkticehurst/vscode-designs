---
id: 01M7X9NM387RGM186FBS8HDYAN
title: Keep scope pickers synchronized to the active session
status: proposed
scope: choice
thread: agent-customizations
decidedAt: 2026-11-17T17:56:01.838Z
recordedAt: 2026-11-20T20:16:52.328Z
question: Should scope pickers offer an all-or-empty selection, or reflect the current session?
options:
  - id: all
    label: Offer all-workspace, all-agent, and all-environment values
    disposition: rejected
  - id: active
    label: Keep each picker set to the active or most recently selected session value
    prototype: customizations-v16-table
    disposition: chosen
because:
  - text: A meaningful active selection avoids an ambiguous all-scopes state and keeps the view aligned
      with the session the person just left.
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

The V16 prototype records the resulting picker behavior.
