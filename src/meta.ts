declare const __VERSION__: string;
export const NAME = "netcheck",
  VERSION = typeof __VERSION__ === "string" ? __VERSION__ : "0.0.1",
  REPO_URL = "https://github.com/Hiheys/" + NAME,
  DEFAULT_HOST = "example.com",
  PUBLIC = ["1.1.1.1", "8.8.8.8"];
