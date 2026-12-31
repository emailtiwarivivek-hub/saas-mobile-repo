export class ApiError extends Error {
  name = 'ApiError'; // error reports skip it by this name (cleanEvent.ts)
  constructor(public status: number, message: string) { super(message); }
}
