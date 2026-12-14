export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "PROMO_INVALID"
  | "PROMO_INACTIVE"
  | "PROMO_USAGE_LIMIT_REACHED"
  | "PROMO_DISCOUNT_ZERO"
  | "PROMO_CODE_EXISTS"
  | "PROMO_NOT_FOUND"
  | "PROMO_MAX_USES_BELOW_USED_COUNT"
  | "PRODUCT_NOT_FOUND"
  | "CHECKOUT_REQUOTE_REQUIRED"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "SERVER_CONFIGURATION_ERROR"
  | "DATABASE_ERROR"
  | "INTERNAL_ERROR";

export type ValidationIssue = {
  path: string;
  message: string;
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly issues?: ValidationIssue[];

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number,
    issues?: ValidationIssue[],
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.issues = issues;
  }
}

export class SupabaseConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigurationError";
  }
}

export function validationError(issues: ValidationIssue[]): ApiError {
  return new ApiError("INVALID_REQUEST", "Request validation failed.", 400, issues);
}

export function databaseError(): ApiError {
  return new ApiError(
    "DATABASE_ERROR",
    "The request could not be completed.",
    500,
  );
}
