import { useData } from './useData'

export function useThoughts() {
  const {
    thoughts,
    archive,
    addThought,
    deleteThought,
    archiveThought,
    moveThought,
    updateThought,
    unlockDueThoughts,
    restoreFromArchive,
    deleteFromArchive,
  } = useData()

  return {
    thoughts,
    archive,
    addThought,
    deleteThought,
    archiveThought,
    moveThought,
    updateThought,
    unlockDueThoughts,
    restoreFromArchive,
    deleteFromArchive,
  }
}
