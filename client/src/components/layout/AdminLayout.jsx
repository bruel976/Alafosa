import { Outlet } from 'react-router-dom'
import AdminSidebar from './AdminSidebar.jsx'
import AdminTopbar from './AdminTopbar.jsx'

export default function AdminLayout() {
  return (
    <>
      <AdminSidebar />
      <div className="pl-72">
        <AdminTopbar />
        <main className="relative pt-20 bg-surface min-h-screen">
          <Outlet />
        </main>
      </div>
    </>
  )
}
