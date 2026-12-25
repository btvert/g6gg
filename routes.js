export const routes = [
  "dashboard",
  "studio",
  "signup",
  "login",
  "welcome",
  "reset",
  "recover",
  "auth",
  "spotify",
];
export const reserved = [
  ...routes,
  "api",
  "assets",
  "admin",
  "support",
  "settings",
  "leaderboard",
  "privacy",
  "terms",
  "profile-icon",
];
export function validHandle(s) {
  return /^[a-z0-9_]{3,24}$/.test(s) && !reserved.includes(s);
}
