import { Outlet } from 'react-router-dom'
import StorefrontHeader from './StorefrontHeader.jsx'
import StorefrontFooter from './StorefrontFooter.jsx'

export default function StorefrontLayout() {
  return (
    <>
      <StorefrontHeader />
      <main className="w-full pt-20">
        <Outlet />
      </main>
      <StorefrontFooter />
    </>
  )
}
