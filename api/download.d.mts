// Types for api/download.mjs (the website's download address), for its tests.
type Headers = Record<string, string | undefined>;

export declare const EVENT: string;
export declare const CANTONS: Readonly<Record<string, string>>;
export declare function placeOf(headers: Headers): { canton: string; country: string };
export declare function sourceOf(referer: string | undefined): { from: string; language?: string };

interface Req {
  method?: string;
  url?: string;
  headers?: Headers;
}
interface Res {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(): void;
}
export default function handler(
  req: Req,
  res: Res,
  options?: {
    env?: Record<string, string | undefined>;
    track?: (name: string, data: object, options: { headers: object }) => Promise<unknown>;
    wait?: number;
  },
): Promise<void>;
