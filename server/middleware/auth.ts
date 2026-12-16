import { getSessionUser } from "../utils/auth";

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event);
  const path = url.pathname;
  const isPage =
    path === "/" ||
    path === "/login" ||
    path === "/register" ||
    path === "/app" ||
    path.startsWith("/app/");
  if (!isPage) return;

  const user = await getSessionUser(event);
  if (path === "/login") {
    if (user) return sendRedirect(event, "/app", 302);
    return sendRedirect(event, `/${url.search}`, 302);
  }
  if (path === "/register" && user) {
    return sendRedirect(event, "/app", 302);
  }
  if (path === "/" && user) {
    return sendRedirect(event, "/app", 302);
  }
  if (path.startsWith("/app") && !user) {
    return sendRedirect(event, `/?next=${encodeURIComponent(path)}`, 302);
  }
});
