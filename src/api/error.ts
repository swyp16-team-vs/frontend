// 입력 오류 때 서버가 알려 주는 칸. 이유는 reasonOptions[0].body처럼 온다.
export type ApiFieldError = { field: string; message?: string };

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly detail?: string,
    public readonly errors: ApiFieldError[] = [],
  ) {
    super(`ApiError ${status}: ${code}`);
    this.name = 'ApiError';
  }
}
