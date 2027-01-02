# AGENTS.reference.md

## Provenance And Decisions

- Agentskill Version: `2.1.0`.
- Evidence Schema Version: `4`.
- Repository Revision: `cd9b7b3b7931d4be185e1b58037afd9a617ac36b`.
- Configuration: default signature enabled.
- Maintainer-Confirmed Decisions: the name and the address; six tiles and a page for each kind of links; the
  links and their texts; the look of the site and its standards; the feather chain as a sibling of the Plume (2027-01-02).
- Implementation Decisions: the drawings are a cut copy from the site instead of a shared package, because two
  small sites do not carry the cost of a third release; releases happen only by tag.
- Unresolved Uncertainty: Lighthouse is measured by hand only.

## Evidence

Agentskill 2.1.0 scopes and evidence (schema 4), with signature auto and standard budget, found the root scope.
`links-web/` has no guidance of its own, because it holds all the code. Direct inspection covered the TypeScript
and Astro sources, the styles, the configuration, the `Makefile`, `lefthook.yml`, and `.github/workflows`.

---

> Generated and maintained by [Agentskill](https://github.com/airscripts/agentskill).
> Do not touch this file. It is automatically managed by Agentskill.
