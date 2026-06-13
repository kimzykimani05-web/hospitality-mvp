type Result<T> = 
  | { success: true; data: T }
  | { success: false; error: string };

export const ok = <T>(data: T): Result<T> => ({ success: true, data });
export const err = <T>(error: string): Result<T> => ({ success: false, error } as Result<T>);

export const isOk = <T>(result: Result<T>): result is { success: true; data: T } => result.success;
export const isErr = <T>(result: Result<T>): result is { success: false; error: string } => !result.success;

export type { Result };