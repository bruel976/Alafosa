import { Link } from 'react-router-dom'

const COLONNES = [
  {
    titre: 'Marketplace',
    liens: [
      { libelle: 'Catalogue', to: '/catalogue' },
      { libelle: 'Artisans', to: '/catalogue' },
      { libelle: 'Mes commandes', to: '/mes-commandes' },
    ],
  },
  {
    titre: 'Contact',
    liens: [
      { libelle: 'Créer un compte', to: '/inscription' },
      { libelle: 'Se connecter', to: '/connexion' },
      { libelle: 'Mon panier', to: '/panier' },
    ],
  },
]

export default function StorefrontFooter() {
  return (
    <footer className="w-full bg-surface-container-highest py-16 mt-20">
      <div className="max-w-container-max mx-auto px-margin-mobile lg:px-margin-desktop">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter mb-12">
          <div className="col-span-2 text-left">
            <img alt="Alafosa" className="h-10 mb-6 opacity-80" src="/images/logo-alafosa.jpg" />
            <p className="text-body-md font-body-md text-on-surface-variant max-w-sm">
              Bridging ancestral Malagasy craftsmanship with a global marketplace. Every piece tells a story of the Red Island.
            </p>
          </div>
          {COLONNES.map((colonne) => (
            <div key={colonne.titre} className="flex flex-col gap-4">
              <h4 className="font-label-md text-label-md text-on-surface uppercase tracking-widest">{colonne.titre}</h4>
              {colonne.liens.map((lien) => (
                <Link key={lien.libelle} className="text-body-md font-body-md text-on-surface-variant hover:text-primary" to={lien.to}>
                  {lien.libelle}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="h-1 w-24 bg-primary mb-8"></div>
        <div className="text-label-sm font-label-sm text-on-surface-variant flex justify-between items-center">
          <p>© 2024 Alafosa. Made with pride in Madagascar.</p>
        </div>
      </div>
    </footer>
  )
}
