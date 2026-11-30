import type { DB, Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import * as projectQueries from "../projects/projects.query";
import * as wellQueries from "../wells/well.query";

export async function requireWell(wellId: string, executor: DB | Transaction) {
  if (!(await wellQueries.findById(wellId, executor))) {
    throw new DomainError("WELL_NOT_FOUND", "Well not found.");
  }
}

/** Lock Project → Well before any engineering record; historical reads continue using requireWell. */
// Future Well writes need the same parent checks; combined lifecycle/child transactions must
// take Project FOR UPDATE first rather than upgrading shared locks after child work.
export async function requireWritableWell(wellId: string, tx: Transaction) {
  const parent = await wellQueries.findParentById(wellId, tx);
  if (!parent) throw new DomainError("WELL_NOT_FOUND", "Well not found.");

  const project = await projectQueries.findByIdForShare(parent.project_id, tx);
  if (!project)
    throw new DomainError("PROJECT_NOT_FOUND", "Project not found.");

  const well = await wellQueries.findByIdForShare(wellId, tx);
  // A concurrent reassignment must not permit a write protected by the wrong Project lock.
  if (!well || well.project_id !== project.id)
    throw new DomainError("WELL_NOT_FOUND", "Well not found.");
  if (project.archived_at !== null)
    throw new DomainError(
      "PROJECT_ARCHIVED",
      "Archived projects cannot be modified.",
    );
  if (well.archived_at !== null)
    throw new DomainError(
      "WELL_ARCHIVED",
      "Archived wells cannot be modified.",
    );
}
