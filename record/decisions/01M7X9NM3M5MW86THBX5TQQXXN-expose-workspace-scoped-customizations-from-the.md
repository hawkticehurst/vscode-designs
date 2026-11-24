---
id: 01M7X9NM3M5MW86THBX5TQQXXN
title: Expose workspace-scoped customizations from the session panel
status: proposed
scope: direction
thread: agent-customizations
decidedAt: 2026-11-18T20:44:11.741Z
recordedAt: 2026-11-20T20:16:52.340Z
question: How should workspace-scoped agent customizations be discoverable during a session?
options:
  - id: global-only
    label: Keep workspace-scoped skills, agents, and instructions only in global management
    disposition: rejected
  - id: nested-panel
    label: Provide access from the session panel, including a nested table view
    prototype: customizations-v19-manage-tables
    disposition: chosen
because:
  - text: People need to inspect workspace-scoped agent resources in the context where they are loaded;
      a nested view can expose them without crowding the panel top level.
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

This paraphrases a direct exploration request. Details from collaborator meeting materials are intentionally omitted.
