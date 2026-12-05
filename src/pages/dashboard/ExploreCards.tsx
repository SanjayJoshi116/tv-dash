import type { JSX } from 'react'
import { Button, Card, Col, Row, Typography } from 'antd'
import { BarChartOutlined, UnorderedListOutlined } from '@ant-design/icons'
import type { Theme } from '../../types/theme'
import { FONT, cardStyle, GUTTER } from '../../constants/layout'
import { CHART_COUNT } from '../../components/charts/chartCount'
import type { Go } from '../../routes/useGo'
import type { PagePath } from '../../routes/paths'

const { Text } = Typography

const EXPLORE_CARDS: {
  title: string
  subtitle: string
  button: string
  icon: JSX.Element
  to: PagePath
  primary: boolean
}[] = [
  {
    title: 'Browse the full catalogue',
    subtitle: 'Search, filter, and sort every show',
    button: 'Go to Shows',
    icon: <UnorderedListOutlined />,
    to: '/shows',
    primary: true,
  },
  {
    title: 'Dive into the analytics',
    subtitle: `${CHART_COUNT} charts on genres, ratings, watch time, and more`,
    button: 'Go to Statistics',
    icon: <BarChartOutlined />,
    to: '/stats',
    primary: false,
  },
]

interface Props {
  theme: Theme
  go: Go
}

export function ExploreCards({ theme, go }: Props) {
  const baseCard = cardStyle(theme)
  return (
    <Row gutter={GUTTER.outer}>
      {EXPLORE_CARDS.map(({ title, subtitle, button, icon, to, primary }) => (
        <Col key={to} xs={24} sm={12}>
          <Card
            size="small"
            style={{ ...baseCard, height: '100%' }}
            styles={{
              body: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              },
            }}
          >
            <div>
              <Text strong style={{ fontSize: FONT.emphasis, display: 'block' }}>
                {title}
              </Text>
              <Text type="secondary" style={{ fontSize: FONT.small }}>
                {subtitle}
              </Text>
            </div>
            <Button type={primary ? 'primary' : 'default'} icon={icon} onClick={() => go(to)}>
              {button}
            </Button>
          </Card>
        </Col>
      ))}
    </Row>
  )
}
