export type PermissionKind='capture'|'accessibility';
/** A declined grant never blocks the independent next permission. */
export function nextPermission(granted:{capture:boolean;accessibility:boolean},attempted:ReadonlySet<string>):PermissionKind|null{return (['capture','accessibility']as const).find(kind=>!granted[kind]&&!attempted.has(kind))??null;}
