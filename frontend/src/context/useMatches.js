import { useContext } from 'react'
import { MatchContext } from './matchContextInstance'

export const useMatches = () => {
  const context = useContext(MatchContext)
  if (!context) {
    throw new Error('useMatches must be used within a MatchProvider')
  }
  return context
}
