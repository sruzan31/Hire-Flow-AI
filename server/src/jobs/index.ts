/**
 * Background worker task definitions and async job orchestrations
 */
export interface BackgroundJob<T = any> {
  id: string;
  type: string;
  data: T;
  createdAt: Date;
}
