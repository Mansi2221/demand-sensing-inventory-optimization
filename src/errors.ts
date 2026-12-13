export class DemandSensingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DemandSensingError";
  }
}

export class RateLimitError extends DemandSensingError {
  readonly resetAt: Date;

  constructor(resetTimestamp: number) {
    const resetAt = new Date(resetTimestamp);
    super(`API rate limit exceeded. Resets at ${resetAt.toISOString()}`);
    this.name = "RateLimitError";
    this.resetAt = resetAt;
  }
}

export class ValidationError extends DemandSensingError {
  constructor(field: string, reason: string) {
    super(`Invalid ${field}: ${reason}`);
    this.name = "ValidationError";
  }
}
