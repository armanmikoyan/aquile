/** JSON returned by the Engine HTTP error middleware. */
export interface EngineErrorResponse {
  error: {
    message: string;
    status: number;
  };
}
