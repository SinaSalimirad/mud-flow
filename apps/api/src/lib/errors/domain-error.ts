/** A safe domain message and stable code; HTTP mapping belongs to the controller boundary. */
export class DomainError extends Error {
  override name = "DomainError";

  constructor(
    readonly code: string,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}
