import {
  BarChart3,
  HandCoins,
  Landmark,
  LayoutDashboard,
  Package,
  PiggyBank,
  Receipt,
  ReceiptText,
  Settings,
  ShoppingCart,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    label: "Operations",
    items: [
      { label: "POS", href: "/pos", icon: ShoppingCart },
      { label: "Sales", href: "/sales", icon: ReceiptText },
      { label: "Items", href: "/items", icon: Package },
      { label: "Purchases", href: "/purchases", icon: Truck },
    ],
  },
  {
    label: "Money",
    items: [
      { label: "Udhaar", href: "/udhaar", icon: HandCoins },
      { label: "Payables", href: "/payables", icon: Wallet },
      { label: "Expenses", href: "/expenses", icon: Receipt },
      { label: "Accounts and Cash", href: "/accounts", icon: Landmark },
    ],
  },
  {
    label: "Insights",
    items: [
      { label: "Dashboard", href: "/", icon: LayoutDashboard },
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Committees", href: "/committees", icon: PiggyBank },
    ],
  },
  {
    label: "Setup",
    items: [{ label: "Settings", href: "/settings", icon: Settings }],
  },
];

export const allNavItems = navGroups.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.label })),
);

export function findNav(pathname: string) {
  return (
    allNavItems.find((item) => item.href === pathname) ??
    allNavItems.find((item) => item.href !== "/" && pathname.startsWith(item.href)) ??
    allNavItems[0]
  );
}
