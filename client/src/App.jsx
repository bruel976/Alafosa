import { Route, Routes } from 'react-router-dom'
import StorefrontLayout from './components/layout/StorefrontLayout.jsx'
import AdminLayout from './components/layout/AdminLayout.jsx'
import ProtectionRole from './components/layout/ProtectionRole.jsx'
import Accueil from './pages/Accueil.jsx'
import Catalogue from './pages/Catalogue.jsx'
import ProduitDetail from './pages/ProduitDetail.jsx'
import Boutique from './pages/Boutique.jsx'
import Panier from './pages/Panier.jsx'
import Connexion from './pages/Connexion.jsx'
import Inscription from './pages/Inscription.jsx'
import MesCommandes from './pages/MesCommandes.jsx'
import CommandeDetail from './pages/CommandeDetail.jsx'
import VendorDashboard from './pages/VendorDashboard.jsx'
import VendorProducts from './pages/VendorProducts.jsx'
import VendorOrders from './pages/VendorOrders.jsx'
import VendorSettings from './pages/VendorSettings.jsx'
import AdminUsers from './pages/AdminUsers.jsx'
import AdminCategories from './pages/AdminCategories.jsx'
import AdminSettings from './pages/AdminSettings.jsx'
import NonTrouvee from './pages/NonTrouvee.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<Accueil />} />
        <Route path="/catalogue" element={<Catalogue />} />
        <Route path="/produits/:id" element={<ProduitDetail />} />
        <Route path="/boutiques/:id" element={<Boutique />} />
        <Route path="/panier" element={<Panier />} />
        <Route path="/connexion" element={<Connexion />} />
        <Route path="/inscription" element={<Inscription />} />

        <Route element={<ProtectionRole roles={['client']} />}>
          <Route path="/mes-commandes" element={<MesCommandes />} />
          <Route path="/mes-commandes/:id" element={<CommandeDetail base="/mes-commandes" />} />
        </Route>

        <Route path="*" element={<NonTrouvee />} />
      </Route>

      <Route element={<ProtectionRole roles={['vendeur']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/vendor/dashboard" element={<VendorDashboard />} />
          <Route path="/vendor/products" element={<VendorProducts />} />
          <Route path="/vendor/orders" element={<VendorOrders />} />
          <Route path="/vendor/orders/:id" element={<CommandeDetail base="/vendor/orders" />} />
          <Route path="/vendor/settings" element={<VendorSettings />} />
        </Route>
      </Route>

      <Route element={<ProtectionRole roles={['administrateur']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>
      </Route>
    </Routes>
  )
}
