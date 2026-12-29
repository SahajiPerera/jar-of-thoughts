import { useContext } from 'react'
import { DataContext } from '../contexts/data-context'

export function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData must be used within DataProvider')
  return context
}
