const MOTIFS = {
  pointille:
    "bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMCAyaDEwbTEwIDBoMTBtMTAgMGgxMCIgc3Ryb2tlPSIjZGVjMGI5IiBzdHJva2Utd2lkdGg9IjIiIGZpbGw9Im5vbmUiLz48L3N2Zz4=')] bg-repeat-x opacity-40",
  tisse:
    "bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMCAwaDEwdjRIMHptMjAgMGgxMHY0SDIweiIgZmlsbD0iIzQwNTc0NiIgZmlsbC1vcGFjaXR5PSIwLjEiLz48L3N2Zz4=')] opacity-50",
}

export default function SeparateurLamba({ variante = 'pointille', className = '' }) {
  return <div className={`w-full h-1 ${MOTIFS[variante] ?? MOTIFS.pointille} ${className}`}></div>
}
