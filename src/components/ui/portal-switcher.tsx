import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Shield, Building2, ClipboardList, FileCheck, ChevronDown } from 'lucide-react';

// Map icon names to Lucide icon components
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Shield,
  Building2,
  ClipboardList,
  FileCheck,
};

interface PortalSwitcherProps {
  variant?: 'button' | 'compact';
  showCurrentOnly?: boolean;
}

export const PortalSwitcher = ({ variant = 'button', showCurrentOnly = false }: PortalSwitcherProps) => {
  const { availablePortals, setLastVisitedPortal } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Track current portal for last visited
  useEffect(() => {
    const currentPath = location.pathname;
    if (currentPath.startsWith('/admin')) {
      setLastVisitedPortal('/admin');
    } else if (currentPath.startsWith('/office')) {
      setLastVisitedPortal('/office');
    } else if (currentPath.startsWith('/foreman')) {
      setLastVisitedPortal('/foreman');
    } else if (currentPath.startsWith('/portal')) {
      setLastVisitedPortal('/portal');
    }
  }, [location.pathname, setLastVisitedPortal]);

  // Don't show if user has only one portal
  if (availablePortals.length <= 1) {
    return null;
  }

  // Find current portal based on current route
  const currentPortal = availablePortals.find(p => {
    if (location.pathname.startsWith('/admin')) return p.portal === 'admin';
    if (location.pathname.startsWith('/office')) return p.portal === 'office';
    if (location.pathname.startsWith('/foreman')) return p.portal === 'foreman';
    if (location.pathname.startsWith('/portal')) return p.portal === 'client';
    return false;
  });

  // Get portals excluding current one
  const otherPortals = availablePortals.filter(p => p.portal !== currentPortal?.portal);

  const handlePortalSwitch = (route: string) => {
    setLastVisitedPortal(route);
    navigate(route);
  };

  // If showing current only, just show the current portal name
  if (showCurrentOnly && currentPortal) {
    const IconComponent = iconMap[currentPortal.icon] || Shield;
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-accent/10 text-sm">
        <IconComponent className="h-4 w-4" />
        <span className="font-medium">{currentPortal.display_name}</span>
      </div>
    );
  }

  // Compact variant - just show switch buttons
  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-1">
        {otherPortals.map((portal) => {
          const IconComponent = iconMap[portal.icon] || Shield;
          return (
            <Button
              key={portal.portal}
              variant="ghost"
              size="sm"
              onClick={() => handlePortalSwitch(portal.route)}
              className="gap-2"
              title={`Ga naar ${portal.display_name}`}
            >
              <IconComponent className="h-4 w-4" />
              <span className="hidden sm:inline">{portal.display_name}</span>
            </Button>
          );
        })}
      </div>
    );
  }

  // Full dropdown variant
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
        >
          {currentPortal && (
            <>
              {(() => {
                const IconComponent = iconMap[currentPortal.icon] || Shield;
                return <IconComponent className="h-4 w-4" />;
              })()}
              <span className="hidden sm:inline">{currentPortal.display_name}</span>
            </>
          )}
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Wissel van Portal</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {availablePortals.map((portal) => {
          const IconComponent = iconMap[portal.icon] || Shield;
          const isCurrent = portal.portal === currentPortal?.portal;
          return (
            <DropdownMenuItem
              key={portal.portal}
              onClick={() => !isCurrent && handlePortalSwitch(portal.route)}
              className={isCurrent ? 'bg-accent' : ''}
              disabled={isCurrent}
            >
              <IconComponent className="mr-2 h-4 w-4" />
              <span>{portal.display_name}</span>
              {isCurrent && (
                <span className="ml-auto text-xs text-muted-foreground">Huidig</span>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
