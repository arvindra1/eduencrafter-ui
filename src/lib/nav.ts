import {
  Award,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FlaskConical,
  LayoutDashboard,
  LifeBuoy,
  Radio,
  Settings,
} from "lucide-react";

export type NavItem = { label: string; href: string; icon: React.ElementType; badge?: string };

export const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "Learn",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "My Courses", href: "/courses", icon: BookOpen },
      { label: "Live Classes", href: "/live-classes", icon: Radio, badge: "Live" },
      { label: "Labs", href: "/labs", icon: FlaskConical },
    ],
  },
  {
    title: "Progress",
    items: [
      { label: "Assessments", href: "/assessments", icon: ClipboardCheck, badge: "2" },
      { label: "Certificates", href: "/certificates", icon: Award },
      { label: "Schedule", href: "/schedule", icon: CalendarDays },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Help & Support", href: "/help", icon: LifeBuoy },
    ],
  },
];

export const allNavItems = navGroups.flatMap((g) => g.items);
