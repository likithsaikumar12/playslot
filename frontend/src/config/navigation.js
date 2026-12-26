// If your App.jsx routes differ, change only these paths.
export const PROFILE_PATH = "/account/profile";

const dashboardPaths = {
  PLAYER: "/",
  OWNER: "/owner/dashboard",
  ADMIN: "/admin/dashboard",
};

export function getDashboardPath(role) {
  return dashboardPaths[role] || "/";
}

const publicLinks = [
  { label: "Home", to: "/" },
  { label: "Explore Venues", to: "/venues" },
];

const linksByRole = {
  PLAYER: [
    { label: "Explore Venues", to: "/venues" },
    { label: "My Bookings", to: "/player/bookings" },
  ],
  OWNER: [
    { label: "My Venues", to: "/owner/venues" },
    { label: "Timetable", to: "/owner/schedule" },
    { label: "Bookings", to: "/owner/bookings" },
  ],
  ADMIN: [
    { label: "Manage Users", to: "/admin/users" },
    { label: "Operations", to: "/admin/operations" },
  ],
};

export function getNavigation(user) {
  if (!user) return publicLinks;
  const dashboard = { label: "Dashboard", to: getDashboardPath(user.role) };
  if (user.enabled === false || (user.role === "OWNER" && user.approved !== true)) {
    return [dashboard];
  }
  return [dashboard, ...(linksByRole[user.role] || [])];
}

export function isNavigationActive(pathname, path) {
  return path === "/" ? pathname === "/" :
    pathname === path || pathname.startsWith(path + "/");
}
