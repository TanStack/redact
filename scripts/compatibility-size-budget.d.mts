export declare function compatibilitySizeAllowance(
  base: string | undefined,
  row: { profile: string; entry: string; target: string },
  metric: string,
): number

export declare function hydrationSplitFingerprint(root?: URL): string | undefined

export declare function hydrationSplitAllowance(
  base: string | undefined,
  row: { profile: string; entry: string; target: string },
  metric: string,
  fingerprint: string | undefined,
): number

export declare function recoveryFingerprint(root?: URL): string | undefined
export declare function recoveryAllowance(base: string | undefined, row: { profile: string; entry: string; target: string }, metric: string, fingerprint: string | undefined): number

export declare function autofocusFingerprint(root?: URL): string | undefined
export declare function autofocusAllowance(base: string | undefined, row: {profile: string; entry: string; target: string}, metric: string, fingerprint: string | undefined): number

export declare function shellReleaseFingerprint(root?: URL): string | undefined
export declare function shellReleaseAllowance(base: string | undefined, row: {profile: string; entry: string; target: string}, metric: string, fingerprint: string | undefined): number

export declare function staleContextFingerprint(root?: URL): string | undefined
export declare function staleContextAllowance(base: string | undefined, row: {profile: string; entry: string; target: string}, metric: string, fingerprint: string | undefined): number

export declare function waitingSuspenseFingerprint(root?: URL): string | undefined
export declare function waitingSuspenseAllowance(base: string | undefined, row: {profile: string; entry: string; target: string}, metric: string, fingerprint: string | undefined): number
