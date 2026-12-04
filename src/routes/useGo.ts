import { useCallback } from 'react'
import { useNavigate, type NavigateOptions } from 'react-router-dom'
import type { AppTo } from './paths'

// Navigation with typed targets (v0.4.152): the one place app code reaches useNavigate (lint-fenced).
// -1 = browser Back (Show Detail's back button)
export type Go = (to: AppTo | -1, options?: NavigateOptions) => void

export function useGo(): Go {
  const navigate = useNavigate()
  return useCallback(
    (to: AppTo | -1, options?: NavigateOptions) => {
      if (to === -1) void navigate(-1)
      else void navigate(to, options)
    },
    [navigate]
  )
}
