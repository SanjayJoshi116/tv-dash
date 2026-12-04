import type { CSSProperties } from 'react'
import { Tag } from 'antd'
import {
  BgColorsOutlined,
  ExperimentOutlined,
  HeartOutlined,
  QuestionCircleOutlined,
  RocketOutlined,
  SafetyOutlined,
  SmileOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons'
import { genreTagColor } from '../constants/colors'
import { FONT } from '../constants/layout'
import type { TvGenre } from '../types/series'
import { lookup } from '../utils/lookup'

// Icon per common TV genre — a non-color channel next to the tag color (rare genres share
// colors). Lives here, not in constants/colors.ts, which utils import (no React / icons there).
// Partial: rare genres show their name only.
type IconComponent = typeof HeartOutlined
const GENRE_ICONS = {
  'Action & Adventure': ThunderboltOutlined,
  Animation: BgColorsOutlined,
  Comedy: SmileOutlined,
  Crime: SafetyOutlined,
  Documentary: VideoCameraOutlined,
  Drama: HeartOutlined,
  Family: TeamOutlined,
  Kids: RocketOutlined,
  Mystery: QuestionCircleOutlined,
  'Sci-Fi & Fantasy': ExperimentOutlined,
} as const satisfies Partial<Record<TvGenre, IconComponent>>

// The icon for a genre read from the CSV (decorative: the name carries the meaning), or null
function genreIcon(genre: string) {
  const Icon = lookup<IconComponent>(GENRE_ICONS, genre)
  return Icon ? <Icon aria-hidden="true" /> : null
}

const BASE_STYLE: CSSProperties = { margin: 0, fontSize: FONT.caption }

interface Props {
  genre: string
  // Off in spots too cramped for it; the color + name still identify the genre
  icon?: boolean
  // Merged over the base style
  style?: CSSProperties
}

// A genre tag: preset color, optional decorative icon (hidden from screen readers), the name.
// Unknown genres (CSV text): their own text, default color, no icon.
export function GenreTag({ genre, icon = true, style }: Props) {
  return (
    <Tag
      color={genreTagColor(genre)}
      icon={icon ? genreIcon(genre) : null}
      style={style ? { ...BASE_STYLE, ...style } : BASE_STYLE}
    >
      {genre}
    </Tag>
  )
}
