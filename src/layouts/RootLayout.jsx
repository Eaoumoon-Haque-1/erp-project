/**
 * @file Application shell shared by all routed pages.
 * Sections: drawer state, role/menu pre-authorization check, navbar/sidebar, Outlet workspace, and footer.
 * Keep feature business logic out of the root layout.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import apiClient from '../api/client'
import { appMenu } from '../app/menu'
import useAuth from '../auth/useAuth'
import DrawerSidebar from '../components/shared_layout/DrawerSidebar'
import Footer from '../components/shared_layout/Footer'
import { filterMenuByAllowedMenus, isRouteAuthorized } from '../components/shared_layout/menuUtils'
import Navbar from '../components/shared_layout/Navbar'
import Card from '../components/ui/Card'

function RootLayout() {
  const location = useLocation()
  const { session } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerCollapsed, setDrawerCollapsed] = useState(false)
  const sessionKey = session?.accessToken ? `${session.userId ?? ''}:${session.accessToken}` : ''
  const [navState, setNavState] = useState({
    sessionKey: '',
    isAdmin: session?.isAdmin !== false,
    allowedMenus: [],
    failed: false,
  })

  useEffect(() => {
    if (!sessionKey) return undefined
    let active = true

    const loadMyMenus = () => {
      apiClient.get('/menus/my-menus')
        .then((response) => {
          if (!active) return
          const payload = response.data?.data ?? response.data ?? {}
          setNavState({
            sessionKey,
            isAdmin: payload.isAdmin !== false,
            allowedMenus: Array.isArray(payload.allowedMenus) ? payload.allowedMenus : [],
            failed: false,
          })
        })
        .catch(() => {
          if (!active) return
          setNavState((current) => ({
            sessionKey,
            isAdmin: current.sessionKey === sessionKey ? current.isAdmin : session?.isAdmin !== false,
            allowedMenus: current.sessionKey === sessionKey ? current.allowedMenus : [],
            failed: true,
          }))
        })
    }

    loadMyMenus()
    window.addEventListener('cloud-erp:menus-updated', loadMyMenus)
    return () => {
      active = false
      window.removeEventListener('cloud-erp:menus-updated', loadMyMenus)
    }
  }, [session?.isAdmin, sessionKey])

  const isNavResolved = !sessionKey || navState.sessionKey === sessionKey
  const isAdmin = useMemo(() => {
    if (!sessionKey) return false
    if (!isNavResolved) return session?.isAdmin !== false
    return navState.isAdmin
  }, [isNavResolved, navState.isAdmin, session?.isAdmin, sessionKey])

  const visibleMenu = useMemo(() => {
    if (!sessionKey) return []
    if (!isNavResolved) {
      return session?.isAdmin === false ? [] : appMenu
    }
    if (isAdmin) return appMenu
    return filterMenuByAllowedMenus(appMenu, navState.allowedMenus)
  }, [isAdmin, isNavResolved, navState.allowedMenus, session?.isAdmin, sessionKey])

  const isShellAlwaysAllowed = location.pathname === '/' || location.pathname === '/change-password'
  const routeAuthorized = useMemo(() => {
    if (isShellAlwaysAllowed) return true
    if (!isNavResolved) return false
    if (isAdmin) return true
    return isRouteAuthorized(visibleMenu, location.pathname, navState.allowedMenus)
  }, [isAdmin, isNavResolved, isShellAlwaysAllowed, location.pathname, navState.allowedMenus, visibleMenu])

  const handleDrawerToggle = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setDrawerCollapsed((isCollapsed) => !isCollapsed)
      return
    }

    setDrawerOpen((isOpen) => !isOpen)
  }

  return (
    <div className={'flex min-h-screen flex-col bg-app-background'}>
      <Navbar onDrawerToggle={handleDrawerToggle} />
      <div className={'relative flex min-h-0 flex-1 overflow-hidden'}>
        <DrawerSidebar
          open={drawerOpen}
          collapsed={drawerCollapsed}
          menuItems={visibleMenu}
          onNavigate={() => setDrawerOpen(false)}
        />
        {drawerOpen && (
          <button
            type={'button'}
            className={'fixed inset-0 top-14 z-20 bg-black/30 lg:hidden'}
            aria-label={'Close navigation drawer'}
            onClick={() => setDrawerOpen(false)}
          />
        )}
        <main className={'workspace-content min-w-0'}>
          {!isShellAlwaysAllowed && !isNavResolved ? (
            <div className={'mx-auto max-w-screen-2xl'}>
              <Card>
                <p className={'text-sm text-app-muted'}>Verifying menu access...</p>
              </Card>
            </div>
          ) : !routeAuthorized ? (
            <div className={'mx-auto max-w-screen-2xl'}>
              <Card>
                <h1 className={'text-lg font-semibold text-rose-700'}>Access Denied</h1>
                <p className={'mt-1 text-app-muted'}>
                  You do not have permission to access this page.
                </p>
                <div className={'mt-4'}>
                  <Link to={'/'} className={'primary-button'}>
                    Back to Home
                  </Link>
                </div>
              </Card>
            </div>
          ) : (
            <Outlet context={{ isAdmin, allowedMenus: navState.allowedMenus }} />
          )}
        </main>
      </div>
      <Footer />
    </div>
  )
}

export default RootLayout
