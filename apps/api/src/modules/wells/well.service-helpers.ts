import type { Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import * as projectQueries from "../projects/projects.query";

/** Shared parent lock is retained until the owning transaction ends. Always acquire before Well. */
export async function requireWritableProject(
  projectId: string,
  tx: Transaction,
) {
  const project = await projectQueries.findByIdForShare(projectId, tx);
  if (!project)
    throw new DomainError("PROJECT_NOT_FOUND", "Project not found.");
  if (project.archived_at !== null)
    throw new DomainError(
      "PROJECT_ARCHIVED",
      "Archived projects cannot be modified.",
    );
  return project;
}
