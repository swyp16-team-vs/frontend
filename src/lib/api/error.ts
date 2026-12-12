export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(`ApiError ${status}: ${code}`);
    this.name = 'ApiError';
  }
}
