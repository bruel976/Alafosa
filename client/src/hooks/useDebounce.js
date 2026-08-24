import { useEffect, useState } from 'react'

export function useDebounce(valeur, delai = 350) {
  const [differee, setDifferee] = useState(valeur)

  useEffect(() => {
    const minuteur = setTimeout(() => setDifferee(valeur), delai)
    return () => clearTimeout(minuteur)
  }, [valeur, delai])

  return differee
}
