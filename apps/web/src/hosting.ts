/** Set by scripts/build-web.ts. */
declare const PROTOFORGE_HOSTED: boolean

/** True in the static build, which has no compiler or test webhook behind it. */
export const hosted: boolean = PROTOFORGE_HOSTED
