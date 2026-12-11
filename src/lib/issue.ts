import { DATA } from "./data"
import type { Conjecture, Entry } from "./types"

const REPO = DATA.repo

/** A GitHub "new issue" URL that carries the target, its provenance and a plan. */
function issueURL(title: string, body: string, labels?: string): string {
  const query = new URLSearchParams({ title, body })
  const base = `${REPO}/issues/new?${query.toString()}`
  return labels ? `${base}&labels=${encodeURIComponent(labels)}` : base
}

/** Claim link for a catalog row that is not proved yet. */
export function claimURL(entry: Pick<Entry, "id" | "title" | "kind" | "status" | "domain" | "path">): string {
  const body = [
    "## Target",
    entry.title,
    "",
    `Entry: \`${entry.id}\` · kind \`${entry.kind}\` · status \`${entry.status}\``,
    `Domain: \`${entry.domain}\``,
    `Path: \`${entry.path}\``,
    "",
    "## Plan",
    "- [ ] Read the module or challenge statement in full",
    "- [ ] Write the Lean 4 statement with explicit `ModelAssumptions`",
    "- [ ] Run the kernel audit until clean",
    "- [ ] Register in `formalization.yaml` and `STATEMENTS.md`",
    "- [ ] Open a pull request",
  ].join("\n")
  return issueURL(`Claim: ${entry.id}`, body)
}

/** Claim link for a conjecture, which carries its statement into the issue body. */
export function conjectureURL(c: Conjecture): string {
  const domains = c.domains?.length ? c.domains : [c.domain]
  const body = [
    "## Target",
    c.title,
    "",
    `Domain: ${domains.map((d) => `\`${d}\``).join(", ")}`,
    `Backlog label: \`${c.label}\``,
    "",
    "## Statement",
    c.body,
    "",
    "## Plan",
    "- [ ] Draft the Lean 4 statement with explicit `ModelAssumptions`",
    "- [ ] Verify the open-problem status against the literature",
    "- [ ] Register in `formalization.yaml` and `STATEMENTS.md`",
    "- [ ] Open a pull request",
  ].join("\n")
  return issueURL(`Claim: ${c.title}`, body, "conjecture")
}
