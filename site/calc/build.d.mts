export function bundle(
  entry:
    | 'main.ts'
    | 'married.ts'
    | 'communes.ts'
    | 'payout.ts'
    | 'ask.ts'
    | 'engine.ts'
    | 'payout-engine.ts'
    | 'ask-engine.ts',
): Promise<string>;
