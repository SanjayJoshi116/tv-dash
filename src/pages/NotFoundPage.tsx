import { useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button, Empty, Typography } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { NAV_PAGES } from '../routes/pages'
import { closestPath } from '../utils/fuzzy'
import { SearchShowsForm } from '../components/SearchShowsForm'
import { SPACING } from '../constants/layout'
import { useGo } from '../routes/useGo'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'

const { Text } = Typography

export function NotFoundPage() {
  const go = useGo()
  const { pathname } = useLocation()
  // The suggestion always leads to another page: cross-fade unless reduced motion
  const reducedMotion = usePrefersReducedMotion()
  // A page whose path is a typo away ("/stast" → Statistics; /stat is an alias and never gets here). The link target comes from the page
  // table, never from the URL; the URL itself is not echoed.
  const suggestion = useMemo(() => {
    const path = closestPath(
      pathname,
      NAV_PAGES.map((p) => p.path)
    )
    return NAV_PAGES.find((p) => p.path === path) ?? null
  }, [pathname])

  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACING.lg,
      }}
    >
      <Empty
        style={{ margin: 0 }}
        description={
          <>
            <Text strong>Page not found</Text>
            <br />
            <Text type="secondary">No page exists at this URL</Text>
          </>
        }
      />
      {suggestion && (
        <Text id="notfound-suggestion">
          Did you mean{' '}
          <Link to={suggestion.path} viewTransition={!reducedMotion}>
            {suggestion.nav.label}
          </Link>
          ?
        </Text>
      )}
      <SearchShowsForm />
      <Button icon={<ArrowLeftOutlined />} onClick={() => go('/')}>
        Back to Dashboard
      </Button>
    </div>
  )
}
