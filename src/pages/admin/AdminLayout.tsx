import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bell,
  Settings,
  LogOut,
  ChevronDown,
  Menu,
  Store,
  Search,
  Sun,
  Moon,
  Shield,
  Palette,
  FileText,
  UserCog,
  Code,
  HelpCircle,
  Image,
  type LucideIcon,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { 
  SidebarProvider, 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupLabel, 
  SidebarGroupContent, 
  SidebarMenu, 
  SidebarMenuItem, 
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarTrigger,
  useSidebar
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import logoFallback from '@/assets/logo.png';
import { cn } from '@/lib/utils';
import { useAdminViewport } from '@/hooks/useAdminViewport';
import { useElementCssHeight } from '@/hooks/useElementCssHeight';
import { useStoreSettings } from '@/hooks/useStoreContent';
import { useAdminRole } from '@/hooks/useAdminRole';
import { useDarkMode } from '@/hooks/useDarkMode';
import { hasPermission } from '@/lib/permissions';
import { isAdminUrlHidden } from '@/config/admin';

import { AdminAuthProvider, useAdminAuthProviderValue, useAdminSessionExpired } from '@/contexts/AdminAuthContext';

const SetupWizard = lazy(() => import('@/components/admin/SetupWizard').then(m => ({ default: m.SetupWizard })));
import { GlobalSearch } from '@/components/admin/GlobalSearch';
import { PublishSiteButton } from '@/components/admin/PublishSiteButton';

interface MenuItem {
  title: string;
  url?: string;
  icon: LucideIcon;
  permission?: string;
  badge?: string;
  children?: { title: string; url: string; permission?: string }[];
}

interface MenuSection {
  label: string;
  items: MenuItem[];
}

const allMenuSections: MenuSection[] = [
  {
    label: 'Geral',
    items: [
      { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
      { title: 'Avisos de reposição', url: '/admin/avisos-reposicao', icon: Bell, permission: 'customers.read' },
    ],
  },
  {
    label: 'Conteúdo & Aparência',
    items: [
      {
        title: 'Loja Online',
        icon: Palette,
        permission: 'personalization.read',
        children: [
          { title: 'Home Page', url: '/admin/personalizacao' },
          { title: 'Banners', url: '/admin/banners' },
          { title: 'Banners de Destaque', url: '/admin/banners-destaque' },
          { title: 'Tema Visual', url: '/admin/tema' },
          { title: 'Redes Sociais', url: '/admin/redes-sociais' },
        ]
      },
      {
        title: 'Páginas',
        icon: FileText,
        permission: 'personalization.read',
        children: [
          { title: 'Institucionais', url: '/admin/paginas' },
          { title: 'Blog', url: '/admin/blog' },
        ]
      },
      { title: 'Galeria de Mídia', url: '/admin/galeria', icon: Image, permission: 'personalization.read' },
    ],
  },
  {
    label: 'Configurações',
    items: [
      { title: 'Geral', url: '/admin/configuracoes', icon: Settings, permission: 'settings.read' },
      { title: 'Equipe & Acessos', url: '/admin/equipe', icon: UserCog, permission: 'team.read' },
    ],
  },
  {
    label: 'Sistema',
    items: [
      { title: 'Código Externo', url: '/admin/configuracoes/codigo', icon: Code, permission: 'settings.read' },
      { title: 'Central de Ajuda', url: '/admin/ajuda', icon: HelpCircle },
      { title: 'Super Admin', url: '/admin/super', icon: Shield, permission: 'super_admin.access' },
    ],
  },
];

// Flatten for legacy compatibility (getPageTitle, etc.)
const allMenuItems: MenuItem[] = allMenuSections.flatMap(s => s.items);

// Mobile bottom tab bar items
const mobileTabItems = [
  { title: 'Home', url: '/admin', icon: LayoutDashboard },
  { title: 'Aparência', url: '/admin/personalizacao', icon: Palette },
  { title: 'Páginas', url: '/admin/paginas', icon: FileText },
  { title: 'Mídia', url: '/admin/galeria', icon: Image },
];

function useFilteredMenu(): MenuSection[] {
  const { role, can } = useAdminRole();

  return useMemo(() => allMenuSections.reduce<MenuSection[]>((sections, section) => {
    const filteredItems = section.items.reduce<MenuItem[]>((acc, item) => {
      if (item.permission && !can(item.permission)) return acc;
      // Modo Shopify: esconde itens diretos cuja URL está na lista
      if (item.url && isAdminUrlHidden(item.url)) return acc;

      if (item.children) {
        const filteredChildren = item.children.filter(child => {
          if (isAdminUrlHidden(child.url)) return false;
          if (!child.permission) return true;
          if (child.permission === 'team.read') return role === 'owner';
          if (child.permission === 'settings.read') return role === 'owner' || role === 'manager';
          return can(child.permission);
        });
        if (filteredChildren.length > 0) {
          acc.push({ ...item, children: filteredChildren });
        }
      } else {
        acc.push(item);
      }
      return acc;
    }, []);

    if (filteredItems.length > 0) {
      sections.push({ ...section, items: filteredItems });
    }
    return sections;
  }, []), [role, can]);
}

function AdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';
  const onSessionExpired = useAdminSessionExpired();
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const { data: storeSettings } = useStoreSettings();
  const logoSrc = storeSettings?.header_logo_url || storeSettings?.logo_url || logoFallback;
  const menuSections = useFilteredMenu();

  useEffect(() => {
    const groupsToOpen: string[] = [];
    menuSections.forEach(section => {
      section.items.forEach(item => {
        if (item.children?.some(child => location.pathname === child.url)) {
          groupsToOpen.push(item.title);
        }
      });
    });
    setOpenGroups(prev => [...new Set([...prev, ...groupsToOpen])]);
  }, [location.pathname]);

  const toggleGroup = (title: string) => {
    setOpenGroups(prev => 
      prev.includes(title) 
        ? prev.filter(g => g !== title)
        : [...prev, title]
    );
  };

  const handleLogout = () => {
    onSessionExpired();
  };

  const isActiveRoute = (url?: string) => {
    if (!url) return false;
    return location.pathname === url;
  };

  const isGroupActive = (children?: { url: string }[]) => {
    if (!children) return false;
    return children.some(child => location.pathname === child.url);
  };

  return (
    <Sidebar className="border-r bg-sidebar" collapsible="icon">
      <div className="p-4 border-b">
        <Link to="/admin" className="flex items-center gap-2">
          <img src={logoSrc} alt={storeSettings?.store_name || 'Loja'} className="h-8 max-w-[140px] object-contain" />
        </Link>
      </div>
      <SidebarContent>
        {menuSections.map((section, sectionIdx) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => (
                  item.children ? (
                    <Collapsible
                      key={item.title}
                      open={openGroups.includes(item.title)}
                      onOpenChange={() => toggleGroup(item.title)}
                    >
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton 
                            className={cn(
                              "w-full justify-between",
                              isGroupActive(item.children) && "bg-primary/10 text-primary font-medium"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <item.icon className="h-4 w-4" />
                              <span>{item.title}</span>
                            </span>
                            <ChevronDown className={cn(
                              "h-3.5 w-3.5 text-muted-foreground/60 transition-transform",
                              openGroups.includes(item.title) && "rotate-180"
                            )} />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.children.map((child) => (
                              <SidebarMenuSubItem key={child.url}>
                                <SidebarMenuSubButton 
                                  asChild 
                                  isActive={isActiveRoute(child.url)}
                                >
                                  <Link to={child.url}>{child.title}</Link>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            ))}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </SidebarMenuItem>
                    </Collapsible>
                  ) : (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild isActive={isActiveRoute(item.url)}>
                        <Link to={item.url!} className="flex items-center gap-2">
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <div className="mt-auto border-t">
        <div className="p-3 flex items-center gap-2">
          <Button variant="ghost" size="sm" className="flex-1 justify-start text-muted-foreground hover:text-foreground" asChild>
            <Link to="/" target="_blank">
              <Store className="h-4 w-4 mr-2" />
              {!isCollapsed && 'Ver Loja'}
            </Link>
          </Button>
        </div>
        <div className="px-3 pb-3">
          <Button variant="ghost" size="sm" className="w-full justify-start text-destructive/80 hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            {!isCollapsed && 'Sair'}
          </Button>
        </div>
      </div>
    </Sidebar>
  );
}

// Mobile full-screen menu as a sheet drawer
function MobileMenuSheet() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const { data: storeSettings } = useStoreSettings();
  const logoSrc = storeSettings?.header_logo_url || storeSettings?.logo_url || logoFallback;
  const menuSections = useFilteredMenu();

  useEffect(() => {
    menuSections.forEach(section => {
      section.items.forEach(item => {
        if (item.children?.some(child => location.pathname === child.url)) {
          setOpenGroups(prev => prev.includes(item.title) ? prev : [...prev, item.title]);
        }
      });
    });
  }, [location.pathname]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const toggleGroup = (title: string) => {
    setOpenGroups(prev => 
      prev.includes(title) ? prev.filter(g => g !== title) : [...prev, title]
    );
  };

  const isActiveRoute = (url?: string) => url ? location.pathname === url : false;
  const isGroupActive = (children?: { url: string }[]) => children?.some(c => location.pathname === c.url) ?? false;

  const onSessionExpired = useAdminSessionExpired();
  const handleLogout = () => {
    onSessionExpired();
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Abrir menu administrativo">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(20rem,100vw)] p-0 flex flex-col">
        <SheetHeader className="shrink-0 p-4 pr-16 border-b">
          <SheetTitle className="flex items-center gap-2">
            <img src={logoSrc} alt={storeSettings?.store_name || 'Loja'} className="h-7 max-w-[140px] object-contain" />
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <nav className="py-2">
            {menuSections.map((section, sIdx) => (
              <div key={section.label}>
                {sIdx > 0 && <div className="mx-3 my-2 border-t border-border/50" />}
                <p className="px-4 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/70 font-semibold">
                  {section.label}
                </p>
                <div className="px-2 space-y-0.5">
                  {section.items.map((item) => (
                    item.children ? (
                      <div key={item.title}>
                        <button
                          onClick={() => toggleGroup(item.title)}
                          aria-expanded={openGroups.includes(item.title)}
                          className={cn(
                            "flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-sm transition-colors",
                            isGroupActive(item.children)
                              ? "bg-primary/10 text-primary font-medium"
                              : "text-foreground hover:bg-muted"
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <item.icon className="h-4 w-4" />
                            {item.title}
                          </span>
                          <ChevronDown className={cn(
                            "h-3.5 w-3.5 text-muted-foreground/60 transition-transform",
                            openGroups.includes(item.title) && "rotate-180"
                          )} />
                        </button>
                        {openGroups.includes(item.title) && (
                          <div className="ml-7 mt-1 space-y-0.5 border-l-2 border-muted pl-3">
                            {item.children.map((child) => (
                              <Link
                                key={child.url}
                                to={child.url}
                                className={cn(
                                  "flex min-h-11 items-center px-3 py-2 rounded-md text-sm transition-colors",
                                  isActiveRoute(child.url)
                                    ? "bg-primary/10 text-primary font-medium"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                )}
                              >
                                {child.title}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        key={item.title}
                        to={item.url!}
                        className={cn(
                          "flex min-h-11 items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                          isActiveRoute(item.url)
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                        {item.title}
                      </Link>
                    )
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </ScrollArea>
        <div className="shrink-0 border-t pb-[env(safe-area-inset-bottom)]">
          <div className="p-3">
            <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" asChild>
              <Link to="/" target="_blank">
                <Store className="h-4 w-4 mr-2" />
                Ver Loja
              </Link>
            </Button>
          </div>
          <div className="px-3 pb-3">
            <Button variant="ghost" size="sm" className="w-full justify-start text-destructive/80 hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
// Mobile bottom tab bar
function MobileBottomBar() {
  const location = useLocation();
  const barRef = useRef<HTMLElement>(null);
  useElementCssHeight(barRef, '--admin-bottom-bar-height');

  return (
    <nav ref={barRef} aria-label="Navegação rápida do painel" className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t safe-area-pb">
      <div className="flex items-center justify-around h-14">
        {mobileTabItems.map((item) => {
          const isActive = location.pathname === item.url;
          return (
            <Link
              key={item.url}
              to={item.url}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive && "stroke-[2.5]")} />
              <span className="text-xs font-medium">{item.title}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// Get current page title for mobile header
function getPageTitle(pathname: string): string {
  for (const item of allMenuItems) {
    if (item.url === pathname) return item.title;
    if (item.children) {
      const child = item.children.find(c => c.url === pathname);
      if (child) return child.title;
    }
  }
  return 'Admin';
}

const ADMIN_SESSION_TIMEOUT_MS = 2 * 60 * 60 * 1000;

function DarkModeToggle({ isDark, toggle }: { isDark: boolean; toggle: () => void }) {
  return (
    <Button variant="ghost" size="icon" onClick={toggle} className="h-11 w-11" aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}>
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

function SearchButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outline" size="sm" className="hidden md:flex items-center gap-2 text-muted-foreground h-8 px-3" onClick={onClick}>
      <Search className="h-3.5 w-3.5" />
      <span className="text-xs">Buscar...</span>
      <kbd className="text-[10px] bg-muted px-1.5 py-0.5 rounded ml-2">⌘K</kbd>
    </Button>
  );
}

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useAdminViewport();
  const onSessionExpired = useAdminAuthProviderValue();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const { isDark, toggle: toggleDark } = useDarkMode();

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.classList.contains('dark');
    root.classList.toggle('dark', isDark);
    return () => { root.classList.toggle('dark', previous); };
  }, [isDark]);

  const { data: setupData } = useQuery({
    queryKey: ['store-setup'],
    queryFn: async () => {
      const { data } = await supabase.from('store_setup').select('*').limit(1).maybeSingle();
      return data;
    },
    enabled: isAdmin === true,
  });

  useEffect(() => {
    if (setupData && !setupData.setup_completed) {
      setShowWizard(true);
    }
  }, [setupData]);

  // Modo Shopify: redireciona acessos diretos a rotas ocultas para o dashboard
  useEffect(() => {
    if (isAdmin && isAdminUrlHidden(location.pathname)) {
      navigate('/admin', { replace: true });
    }
  }, [isAdmin, location.pathname, navigate]);

  useEffect(() => {
    checkAdmin();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') onSessionExpired('Sessão encerrada em outro dispositivo ou aba.');
    });

    let timeoutId: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        onSessionExpired('Sessão expirada por inatividade.');
      }, ADMIN_SESSION_TIMEOUT_MS);
    };
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, resetTimer));
    resetTimer();
    return () => {
      subscription?.unsubscribe?.();
      clearTimeout(timeoutId);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [onSessionExpired]);

  const checkAdmin = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate('/admin/login', { replace: true });
      return;
    }

    const { data: member } = await supabase
      .from('admin_members')
      .select('is_active')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (member !== null) {
      if (!member.is_active) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setIsAdmin(true);
      return;
    }

    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', session.user.id)
      .eq('role', 'admin');

    if (!roles || roles.length === 0) {
      navigate('/admin/login', { replace: true });
      return;
    }

    setIsAdmin(true);
  };

  if (isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const wizardOverlay = showWizard ? (
    <Suspense fallback={null}>
      <SetupWizard onComplete={() => setShowWizard(false)} />
    </Suspense>
  ) : null;

  // Mobile layout: top header + content + bottom tab bar
  if (isMobile) {
    return (
      <AdminAuthProvider onSessionExpired={onSessionExpired}>
        <div className={isDark ? 'dark' : ''}>
          {wizardOverlay}
          <GlobalSearch />
          <div className="min-h-screen min-w-0 flex flex-col bg-background text-foreground font-site">
            <header className="sticky top-0 z-40 min-h-14 border-b bg-background flex items-center px-2 gap-1">
              <MobileMenuSheet />
              <h1 className="min-w-0 text-sm font-semibold flex-1 truncate">{getPageTitle(location.pathname)}</h1>
              <DarkModeToggle isDark={isDark} toggle={toggleDark} />
              <PublishSiteButton compact />
              <Button variant="ghost" size="icon" className="h-11 w-11" asChild>
                <Link to="/" target="_blank" aria-label="Abrir loja em nova aba">
                  <Store className="h-4 w-4" />
                </Link>
              </Button>
            </header>
            <main className="admin-main min-w-0 flex-1 p-3 pb-[calc(var(--admin-bottom-bar-height,3.5rem)+1rem)]">
              <Outlet />
            </main>
            <MobileBottomBar />
          </div>
        </div>
      </AdminAuthProvider>
    );
  }

  // Desktop layout: sidebar + content
  return (
    <AdminAuthProvider onSessionExpired={onSessionExpired}>
      <div className={isDark ? 'dark' : ''}>
        {wizardOverlay}
        <GlobalSearch />
        <SidebarProvider className="min-w-0">
          <div className="min-h-screen min-w-0 flex w-full bg-background text-foreground font-site">
            <AdminSidebar />
            <div className="min-w-0 flex-1 flex flex-col">
              <header className="sticky top-0 z-40 min-h-14 border-b bg-background flex items-center px-4 gap-4">
                <SidebarTrigger />
                <SearchButton onClick={() => {
                  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
                }} />
                <div className="flex-1" />
                <DarkModeToggle isDark={isDark} toggle={toggleDark} />
                <PublishSiteButton />
                <Button variant="outline" size="sm" asChild>
                  <Link to="/" target="_blank">Ver Loja</Link>
                </Button>
              </header>
              <main className="admin-main min-w-0 flex-1 p-6 bg-background">
                <Outlet />
              </main>
            </div>
          </div>
        </SidebarProvider>
      </div>
    </AdminAuthProvider>
  );
}
