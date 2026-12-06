import { BiAdjust } from "react-icons/bi";
import { Link, useLocation } from "react-router-dom";
import { pressedClasses } from "@/components/ui/styles";
import {
  PRIMARY_NAV,
  SIDEBAR_ACTIONS,
  SIDEBAR_UTILITIES,
  isNavItemActive,
  type NavItem,
} from "./nav-items";
import { SyncStatusText } from "./sync-status";
import { useTheme } from "./use-theme";

const rowClasses = "flex min-h-11 w-full items-center gap-3 rounded-sm p-2";
const restingRowClasses = `text-neutral-800 can-hover:hover:bg-neutral-100 dark:text-neutral-100 can-hover:dark:hover:bg-neutral-700 ${pressedClasses}`;

function SidebarLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const current = isNavItemActive(item, pathname);
  const Icon = item.icon;
  return (
    <li>
      <Link
        to={item.to}
        aria-current={current ? "page" : undefined}
        className={`${rowClasses} ${
          current
            ? "bg-neutral-800 text-white dark:bg-neutral-100 dark:text-neutral-900"
            : restingRowClasses
        }`}
      >
        <Icon size={24} aria-hidden="true" />
        <span>{item.label}</span>
      </Link>
    </li>
  );
}

const utilityClasses = `inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium ${pressedClasses}`;
const restingUtilityClasses =
  "text-neutral-600 can-hover:hover:text-neutral-900 can-hover:hover:underline dark:text-neutral-300 can-hover:dark:hover:text-neutral-100";
const currentUtilityClasses =
  "text-neutral-900 underline decoration-2 underline-offset-4 dark:text-neutral-100";

function UtilityLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const current = isNavItemActive(item, pathname);
  return (
    <li>
      <Link
        to={item.to}
        aria-current={current ? "page" : undefined}
        className={`${utilityClasses} ${current ? currentUtilityClasses : restingUtilityClasses}`}
      >
        {item.label}
      </Link>
    </li>
  );
}

function DarkModeSwitch() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      className={`gap-1.5 ${utilityClasses} ${restingUtilityClasses}`}
    >
      <BiAdjust size={16} aria-hidden="true" />
      Dark mode
      <span aria-hidden="true" className="font-normal">
        {isDark ? "on" : "off"}
      </span>
    </button>
  );
}

/**
 * Desktop navigation, in two tiers: the four places people browse plus the
 * actions they take, then rarely visited pages as quiet text links at the
 * bottom. The mobile tabs + More screen hold the same destinations.
 */
export default function SidebarMenu() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Main"
      className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-full lg:max-w-[276px] lg:shrink-0 lg:flex-col lg:self-start lg:overflow-y-auto lg:py-8"
    >
      <Link
        to="/home"
        className="mb-6 block px-2 font-robotoSlab text-xl font-bold leading-8"
      >
        Eink Highlights
      </Link>
      <SyncStatusText className="-mt-5 mb-6 px-2" />
      <ul>
        {PRIMARY_NAV.map((item) => (
          <SidebarLink key={item.to} item={item} pathname={pathname} />
        ))}
      </ul>
      <ul className="mt-4 border-t border-neutral-300 pt-4 dark:border-neutral-600">
        {SIDEBAR_ACTIONS.map((item) => (
          <SidebarLink key={item.to} item={item} pathname={pathname} />
        ))}
      </ul>
      <div className="mt-auto pt-8">
        <ul className="flex flex-wrap">
          {SIDEBAR_UTILITIES.map((item) => (
            <UtilityLink key={item.to} item={item} pathname={pathname} />
          ))}
        </ul>
        <DarkModeSwitch />
      </div>
    </nav>
  );
}
