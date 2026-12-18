export function shouldPause(
  json: boolean,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
) {
  return (
    !json &&
    platform === "win32" &&
    !env.WT_SESSION &&
    !env.TERM_PROGRAM &&
    !env.PROMPT
  );
}
