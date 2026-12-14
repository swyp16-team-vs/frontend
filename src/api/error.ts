export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly detail?: string,
  ) {
    super(`ApiError ${status}: ${code}`);
    this.name = 'ApiError';
  }
}
