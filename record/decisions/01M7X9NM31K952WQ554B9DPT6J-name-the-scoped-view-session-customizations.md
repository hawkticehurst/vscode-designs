---
id: 01M7X9NM31K952WQ554B9DPT6J
title: Name the scoped view Session Customizations
status: proposed
scope: choice
thread: agent-customizations
decidedAt: 2026-11-10T18:07:16.907Z
recordedAt: 2026-11-20T20:16:52.321Z
question: How should the session-scoped view be named alongside global customization management?
options:
  - id: same-name
    label: Customizations in both places
    disposition: rejected
  - id: distinct
    label: Session Customizations for the scoped view; Customizations for the global surface
    prototype: customizations-v12
    disposition: chosen
because:
  - text: Distinct labels make the difference between active-session scope and global scope apparent in
      navigation.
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

The naming choice was explicitly directed in the historical conversation; retained here as a proposal until confirmed in Sprue.
