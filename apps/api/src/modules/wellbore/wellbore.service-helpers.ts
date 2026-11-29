import type { DB, Transaction } from "../../db";
import { DomainError } from "../../lib/errors/domain-error";
import { findById } from "../wells/well.query";

export async function requireWell(wellId: string, executor: DB | Transaction) {
  if (!(await findById(wellId, executor))) {
    throw new DomainError("WELL_NOT_FOUND", "Well not found.");
  }
}
