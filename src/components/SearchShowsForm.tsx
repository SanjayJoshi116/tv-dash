import { useNavigate } from 'react-router-dom'
import { Input } from 'antd'
import { showsLink } from '../utils/showsLink'

interface Props {
  // Pre-filled text (Show not found: the unknown id as words) — only ever an input value
  defaultValue?: string
}

// Not-found screens: search → the Shows list searched for the text (showsLink — the value only
// reaches the query string). Empty / blank submits do nothing.
export function SearchShowsForm({ defaultValue }: Props) {
  const navigate = useNavigate()
  return (
    <Input.Search
      id="notfound-search"
      name="q"
      aria-label="Search shows"
      placeholder="Search shows"
      defaultValue={defaultValue}
      enterButton="Search"
      allowClear
      style={{ maxWidth: 360, width: '100%' }}
      onSearch={(value, _e, info) => {
        // The clear button also fires onSearch (source "clear") — not a search
        if (info?.source === 'clear') return
        const q = value.trim()
        if (q) navigate(showsLink({ q }))
      }}
    />
  )
}
