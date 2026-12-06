import { useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Button, Grid, Layout, Typography } from 'antd'
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import { ThemeToggle } from './ThemeToggle'
import { NavProgress } from './NavProgress'
import { GlobalShortcuts } from './GlobalShortcuts'
import { QuickSwitcherButton } from './QuickSwitcherButton'
import { RefreshDataButton } from './RefreshDataButton'
import { AppLogo } from './AppLogo'
import { SidebarMenu } from './SidebarMenu'
import { CsvWarningBanner } from './CsvWarningBanner'
import { OfflineNotice } from './OfflineNotice'
import { StaleDataNotice } from './StaleDataNotice'
import { NewSinceVisitNotice } from './NewSinceVisitNotice'
import { ReplaceConfirmNotice } from './ReplaceConfirmNotice'
import { SourceOfferNotice } from './SourceOfferNotice'
import { DataSourceButton } from './DataSourceButton'
import { FileDropOverlay } from './FileDropOverlay'
import { OpenProgressChip } from './OpenProgressChip'
import { UpdatePrompt } from './UpdatePrompt'
import { BottomNav, BOTTOM_NAV_HEIGHT, type NavItem } from './BottomNav'
import { readyData, useTvData, useTvMeta } from '../context/useTvDataContext'
import { useTheme } from '../ThemeContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useScrollRestoration } from '../hooks/useScrollRestoration'
import { SCROLL_CONTAINER_ID } from '../hooks/useGridWindow'
import { APP_NAME } from '../utils/pageTitle'
import { pageTitleFor } from '../routes/pageTitle'
import { useSidebarCollapsed } from '../hooks/useSidebarCollapsed'
import { NAV_PAGES } from '../routes/pages'
import { matchPage, navKeyFor } from '../routes/matchPage'
import { CanonicalPath } from '../routes/CanonicalPath'
import { KeptPage, useKeptPage } from '../routes/KeptPage'
import { clearMorphCards } from '../utils/posterMorph'
import { useGo } from '../routes/useGo'

const { Sider, Header, Content } = Layout
const { Title } = Typography

// From the PAGES table (routes/pages.ts). Titles and the selected item come from the matched row
// (matchPage): a path with no row is titled "Page not found" in the header and the browser tab.
// `page` = the code prefetched on touch-start / focus (BottomNav).
const NAV_ITEMS: NavItem[] = NAV_PAGES.map(({ page, path, nav: { label, icon: Icon } }) => ({
  key: path,
  label,
  icon: <Icon />,
  page,
}))

export function AppLayout() {
  const theme = useTheme()
  // Shell-level, like the theme: skipped-row warnings apply to every page; data / loading
  // only feed the page title (show name on Show Detail)
  const tvData = useTvData()
  const {
    warnings,
    refresh,
    refreshing,
    loadedAt,
    loadTiming,
    lastChange,
    launchFailed,
    sinceVisit,
    pendingReplace,
    acceptPending,
    rejectPending,
    sourceOffer,
    acceptSourceOffer,
    dismissSourceOffer,
    source,
    opening,
    openFile,
    switchToSiteData,
    confirmForget,
    undoSwitch,
    recentFiles,
    openRecent,
    refreshLocal,
    reconnect,
    diagnostics,
  } = useTvMeta()
  const data = readyData(tvData)
  // A big file's first rows only (progressive first paint): a show not among them may still come
  const loading =
    tvData.status === 'loading' || (tvData.status === 'ready' && tvData.partial === true)
  const location = useLocation()
  const go = useGo()
  const screens = Grid.useBreakpoint()

  const [collapsed, handleCollapse] = useSidebarCollapsed()
  const [broken, setBroken] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  // Content is the scroll container (not window): top on new navigations, restored on Back /
  // Forward. (Bottom-nav visibility lives in BottomNav, mounted only below lg.)
  useScrollRestoration(contentRef)

  // The page-table row for this URL (matches like the router: /Shows/ is Shows, /shows/12/extra
  // is no page). Selected item = the row's nav item, else its parent's (Show Detail → Shows).
  const match = useMemo(() => matchPage(location.pathname), [location.pathname])
  const selectedKey = (match && navKeyFor(match.row)) ?? ''
  // One title for header + tab, so they can't disagree
  const pageTitle = useMemo(() => pageTitleFor({ match, data, loading }), [match, data, loading])
  // The list kept alive behind Show Detail (routes/KeptPage.tsx): while it is the visible page,
  // the outlet isn't rendered, so the page never mounts twice
  const { kept, visible: keptVisible } = useKeptPage()
  // After each navigation commits (the transition's old snapshot is taken by then), the clicked
  // card gives up the poster's transition name (utils/posterMorph.ts)
  useEffect(() => clearMorphCards(), [location.key])
  useDocumentTitle(`${pageTitle} · ${APP_NAME}`)

  const pad = screens.sm ? 24 : 12

  return (
    <Layout style={{ height: '100vh' }}>
      {/* /Stats/ → /stats (replace): one spelling per page URL */}
      <CanonicalPath />
      {/* Fully controlled: no onCollapse — antd fires it on breakpoint changes,
          which would overwrite the saved desktop state in tvdash-sidebar. */}
      <Sider
        trigger={null}
        collapsed={broken || collapsed}
        breakpoint="lg"
        collapsedWidth={broken ? 0 : 80}
        onBreakpoint={setBroken}
        theme={theme.isDark ? 'dark' : 'light'}
        style={{
          background: theme.headerBg,
          borderRight: `1px solid ${theme.borderColor}`,
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: `1px solid ${theme.borderColor}`,
            overflow: 'hidden',
          }}
        >
          <div
            role="img"
            aria-label="TV Dashboard"
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <AppLogo />
            {!collapsed && (
              <Title level={4} aria-hidden="true" style={{ margin: 0, whiteSpace: 'nowrap' }}>
                TV
              </Title>
            )}
          </div>
        </div>
        <SidebarMenu
          collapsed={broken || collapsed}
          selectedKey={selectedKey}
          isDark={theme.isDark}
          onNavigate={go}
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '12px 0',
            borderTop: `1px solid ${theme.borderColor}`,
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => handleCollapse(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          />
        </div>
      </Sider>

      <Layout style={{ overflow: 'hidden' }}>
        <Header
          style={{
            background: theme.headerBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            borderBottom: `1px solid ${theme.borderColor}`,
            flexShrink: 0,
          }}
        >
          <Title level={4} ellipsis style={{ margin: 0, minWidth: 0, flex: 1 }}>
            {pageTitle}
          </Title>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 }}>
            <DataSourceButton
              source={source}
              opening={opening}
              openFile={openFile}
              switchToSiteData={switchToSiteData}
              confirmForget={confirmForget}
              undoSwitch={undoSwitch}
              recentFiles={recentFiles}
              openRecent={openRecent}
              refreshLocal={refreshLocal}
              reconnect={reconnect}
              lastChange={lastChange}
              launchFailed={launchFailed}
              diagnostics={diagnostics}
            />
            <RefreshDataButton
              refresh={refresh}
              refreshing={refreshing}
              loadedAt={loadedAt}
              loadTiming={loadTiming}
              disabled={tvData.status !== 'ready'}
              localData={source.kind !== 'site'}
              lastChange={lastChange}
            />
            <QuickSwitcherButton />
            <ThemeToggle />
          </div>
        </Header>

        {/* Zero-height anchor: the bar overlays the top edge of Content without shifting it */}
        <div style={{ position: 'relative', height: 0, zIndex: 1 }}>
          <NavProgress />
        </div>

        <Content
          id={SCROLL_CONTAINER_ID}
          ref={contentRef}
          style={{
            background: theme.contentBg,
            // Longhands only — mixing `padding` + `paddingBottom` triggers a React rerender warning
            paddingTop: pad,
            paddingInline: pad,
            paddingBottom: broken ? BOTTOM_NAV_HEIGHT + 12 : pad,
            overflowY: 'scroll',
            flex: 1,
          }}
        >
          <div style={{ maxWidth: 1600, margin: '0 auto' }}>
            <UpdatePrompt />
            <FileDropOverlay openFile={openFile} />
            <OpenProgressChip aboveBottomNav={broken} />
            <OfflineNotice hasData={data.length > 0} />
            {/* Keyed by the saved time, so its "saved … ago" is computed fresh for each copy */}
            <StaleDataNotice
              key={loadedAt ?? 0}
              revalidateFailed={source.kind === 'site' && source.phase === 'stale'}
              savedAt={loadedAt}
              refreshing={refreshing}
              refresh={refresh}
            />
            {sourceOffer && (
              <SourceOfferNotice
                offer={sourceOffer}
                accept={acceptSourceOffer}
                dismiss={dismissSourceOffer}
              />
            )}
            {pendingReplace && (
              <ReplaceConfirmNotice
                pending={pendingReplace}
                accept={acceptPending}
                reject={rejectPending}
              />
            )}
            {/* Mounted while there is news: a dismissal lasts until another source clears it */}
            {sinceVisit && data.length > 0 && (
              <NewSinceVisitNotice change={sinceVisit} data={data} />
            )}
            <CsvWarningBanner warnings={warnings} />
            {/* Page loading / errors are the router's: HydrateFallback (first load) and each
                route's errorElement (App.tsx); later navigations keep this page + NavProgress.
                Dashboard / Shows render through the kept tree (routes/KeptPage.tsx), first so it
                stays the same subtree when the outlet comes and goes; one instance per visit */}
            {kept && <KeptPage key={kept.visit} kept={kept} visible={keptVisible} />}
            {!keptVisible && <Outlet />}
          </div>
        </Content>
      </Layout>

      <GlobalShortcuts data={data} />

      {broken && (
        <BottomNav
          items={NAV_ITEMS}
          selectedKey={selectedKey}
          pathname={location.pathname}
          search={location.search}
          scrollRef={contentRef}
          onNavigate={go}
        />
      )}
    </Layout>
  )
}
