import {
  Activity,
  ArrowLeftRight,
  Banknote,
  Clock,
  CreditCard,
  FileCheck2,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MonitorSmartphone,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Truck,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { fetchMe } from "@/api/auth";
import { adminName, useAuth } from "@/auth/store";
import { useIdleTimeout } from "@/auth/useIdleTimeout";
import { useSignOut } from "@/auth/useSignOut";
import { IconButton, Sidebar, toast, type SidebarGroup } from "@/components/primitives";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

/** Navigation grouped by the job, not by service. */
const NAV: SidebarGroup[] = [
  {
    label: "Operations",
    items: [
      { to: "/", label: "Home", icon: LayoutDashboard, end: true },
      { to: "/merchants", label: "Merchants", icon: Store },
      { to: "/orders", label: "Orders", icon: ShoppingCart },
      { to: "/payments", label: "Payments", icon: CreditCard },
      { to: "/support", label: "Support", icon: LifeBuoy },
      { to: "/tasks", label: "Tasks", icon: ListChecks },
    ],
  },
  {
    label: "Growth",
    items: [
      { to: "/office-hours", label: "Office hours", icon: Clock },
      { to: "/marketing/blast", label: "Marketing blast", icon: Megaphone },
      { to: "/marketing/ai", label: "Marketing monitor", icon: Sparkles },
      { to: "/marketing/email", label: "Email marketing", icon: Mail },
      { to: "/cac", label: "CAC registrations", icon: FileCheck2 },
    ],
  },
  {
    label: "Finance and logistics",
    items: [
      { to: "/settlements", label: "Settlements", icon: Banknote },
      { to: "/transfers", label: "Bank transfers", icon: ArrowLeftRight },
      { to: "/logistics", label: "Logistics", icon: Truck },
    ],
  },
  {
    label: "Platform",
    items: [
      { to: "/admins", label: "Admins", icon: ShieldCheck },
      { to: "/users", label: "Users", icon: Users },
      { to: "/sessions", label: "My sessions", icon: MonitorSmartphone },
      { to: "/login-activity", label: "Login activity", icon: KeyRound },
      { to: "/health", label: "System health", icon: Activity },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((group) => group.items.map((item) => ({ to: item.to, end: item.end, group: group.label })));

export const Shell = () => {
  const user = useAuth((state) => state.user);
  const status = useAuth((state) => state.status);
  const setUser = useAuth((state) => state.setUser);
  const signOut = useSignOut();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  const name = adminName(user);
  const isSuper = user?.role === "SUPERADMIN";

  // The task group of the current route. The page owns the title, not the shell.
  const currentGroup = useMemo(() => {
    const path = location.pathname;
    const matches = ALL_ITEMS.filter((item) =>
      item.end ? path === item.to : path === item.to || path.startsWith(`${item.to}/`),
    );
    return matches.sort((a, b) => b.to.length - a.to.length)[0]?.group;
  }, [location.pathname]);

  useIdleTimeout({
    enabled: status === "authenticated",
    onWarn: () =>
      toast.warning("Signing out in 5 minutes", {
        id: "idle-warning",
        description: "Move the mouse or press a key to stay signed in.",
      }),
    onIdle: () => {
      toast.dismiss("idle-warning");
      void signOut({ silent: true });
      toast.error("Signed out after 30 minutes of inactivity");
    },
  });

  useEffect(() => {
    let cancelled = false;

    fetchMe()
      .then((profile) => {
        if (cancelled || !profile) return;
        setUser({
          id: String(
            (profile as unknown as { id?: string; _id?: string }).id ??
            (profile as unknown as { _id?: string })._id ??
            user?.id ??
            "",
          ),
          firstName: profile.firstName ?? "",
          lastName: profile.lastName ?? "",
          email: profile.email,
          role: profile.role,
          active: profile.active,
          lastLoginAt: profile.lastLoginAt ?? null,
          lastLoginIp: (profile as unknown as { lastLoginIp?: string | null }).lastLoginIp ?? null,
        });
      })
      .catch((error: unknown) => {
        const statusCode = (error as { response?: { status?: number } }).response?.status;
        if (statusCode === 403) {
          // The token is valid but this account lost admin access.
          void signOut();
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Close the drawer on navigation.
  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-ui-bg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ui-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-ui-text focus:shadow-popover"
      >
        Skip to content
      </a>

      <Sidebar
        groups={NAV}
        open={navOpen}
        onClose={() => setNavOpen(false)}
        id="primary-navigation"
        header={
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-2 w-2 rounded-full bg-ui-action" />
            <span className="text-base font-semibold text-ui-text">Nile</span>
            <span className="sr-only">admin console</span>
          </span>
        }
        footer={
          <div className="flex items-center gap-3 rounded-card border border-ui-border bg-ui-bg p-2">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ui-success-tint text-xs font-semibold text-ui-success"
            >
              {initials(name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium leading-tight text-ui-text">{name}</p>
              <p className="truncate text-xs leading-tight text-ui-muted" title={user?.email}>
                {user?.email}
              </p>
            </div>
            <IconButton
              label="Sign out"
              icon={LogOut}
              onClick={() => void signOut()}
              className="text-ui-muted hover:bg-ui-surface hover:text-ui-text focus-visible:ring-offset-ui-bg"
            />
          </div>
        }
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-10 mx-3 mt-3 flex h-14 shrink-0 items-center justify-between gap-3 rounded-panel border border-ui-action/25 bg-ui-surface px-4 shadow-card sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <IconButton
              label="Open navigation"
              icon={Menu}
              size="sm"
              className="lg:hidden"
              onClick={() => setNavOpen(true)}
              aria-expanded={navOpen}
              aria-controls="primary-navigation"
            />
            <p className="truncate text-xs font-medium text-ui-muted">{currentGroup ?? "Nile admin"}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                "hidden items-center rounded-full px-2 py-1 text-xs font-medium sm:inline-flex",
                isSuper ? "bg-ui-success-tint text-ui-success" : "bg-ui-bg text-ui-muted",
              )}
            >
              {user?.role ?? "ADMIN"}
            </span>
            <IconButton
              label="Sign out"
              icon={LogOut}
              size="sm"
              className="lg:hidden"
              onClick={() => void signOut()}
            />
          </div>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="flex-1 overflow-y-auto px-4 py-5 focus:outline-none sm:px-5 lg:px-6"
        >
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
