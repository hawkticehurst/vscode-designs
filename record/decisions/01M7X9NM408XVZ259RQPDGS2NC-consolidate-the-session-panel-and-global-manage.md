---
id: 01M7X9NM408XVZ259RQPDGS2NC
title: Consolidate the session panel and global Manage experience
status: proposed
scope: direction
thread: agent-customizations
decidedAt: 2026-11-19T19:57:46.652Z
recordedAt: 2026-11-20T20:16:52.352Z
question: How should the session panel and global management experience fit together?
options:
  - id: separate
    label: Keep separate, unrelated management surfaces
    disposition: rejected
  - id: consolidated
    label: Connect the session panel and Manage surface with contextual controls
    prototype: customizations-v22-panel-manage
    disposition: chosen
because:
  - text: A connected model can preserve the active-session panel while bringing global management into
      a coherent Manage surface.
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
supersedes:
  - 01M7X9NM3NBJY3463FVMAVJNNQ
affects:
  - prototype: customizations-v22-panel-manage
actor:
  kind: agent
  person: product-designer
  name: Copilot
  via: cli
  trust: attested
confirmation: unconfirmed
visibility: team
---

The V22 direction removes general Settings from Manage while retaining customization, runtime, and workbench groupings; it also moves global search access into page headers.
