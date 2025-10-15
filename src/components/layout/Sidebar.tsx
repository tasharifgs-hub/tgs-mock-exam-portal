'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { BookOpen, ClipboardCheck, LayoutDashboard, HelpCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/subjects', label: 'Subjects', icon: BookOpen },
  { href: '/dashboard/exams', label: 'Exams', icon: ClipboardCheck },
  { href: '/dashboard/instructions', label: 'Instructions', icon: HelpCircle },
];

export function Sidebar() {
  const pathname = usePathname();
  const { studentData } = useAuth();

  return (
    <aside className="hidden h-screen w-64 flex-col border-r bg-card md:flex">
      <div className="flex-1 overflow-y-auto">
        <nav className="flex flex-col gap-1 p-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Button
                key={item.label}
                asChild
                variant={isActive ? 'default' : 'ghost'}
                className="justify-start"
              >
                <Link href={item.href}>
                  <item.icon className="mr-2 h-4 w-4" />
                  {item.label}
                </Link>
              </Button>
            );
          })}
        </nav>
      </div>
      <div className="p-4 border-t">
          <div className="text-sm font-semibold">{studentData?.name}</div>
          <div className="text-xs text-muted-foreground">{studentData?.rollNumber}</div>
      </div>
    </aside>
  );
}
