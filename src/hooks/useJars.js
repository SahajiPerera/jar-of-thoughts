import { useData } from './useData'

export function useJars() {
  const { jars, addJar, deleteJar, reorderJars, updateJar } = useData()
  return { jars, addJar, deleteJar, reorderJars, updateJar }
}
