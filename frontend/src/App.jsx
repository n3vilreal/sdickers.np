import Navbar from './components/Navbar'
import Footer from './components/Footer'
import LandingPage from './pages/LandingPage'
import './App.css'
import { Routes, Route, useLocation } from "react-router-dom"
import Login from './pages/Login'
import Signup from './pages/Signup'
import Marketplace from './pages/Marketplace'
import ProductDetail from './pages/ProductDetail'
import Packs from './pages/Packs'
import PackDetail from './pages/PackDetail'
import Posters from './pages/Posters'
import PosterDetail from './pages/PosterDetail'
import Clothing from './pages/Clothing'
import ClothingDetail from './pages/ClothingDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import MyOrders from './pages/MyOrders'
import ProtectedRoute from './components/ProtectedRoute'
import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminProducts from './pages/admin/AdminProducts'
import AdminUsers from './pages/admin/AdminUsers'
import AdminOrders from './pages/admin/AdminOrders'
import AdminPacks from './pages/admin/AdminPacks'
import AdminPosters from './pages/admin/AdminPosters'
import AdminClothing from './pages/admin/AdminClothing'
import AdminPayments from './pages/admin/AdminPayments'
function App() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");
  return (
    <>
      {!isAdminRoute && <Navbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/packs" element={<Packs />} />
        <Route path="/pack/:id" element={<PackDetail />} />
        <Route path="/posters" element={<Posters />} />
        <Route path="/poster/:id" element={<PosterDetail />} />
        <Route path="/clothing" element={<Clothing />} />
        <Route path="/clothing/:id" element={<ClothingDetail />} />
        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <Cart />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <MyOrders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="packs" element={<AdminPacks />} />
          <Route path="posters" element={<AdminPosters />} />
          <Route path="clothing" element={<AdminClothing />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="payments" element={<AdminPayments />} />
        </Route>
      </Routes>
      {!isAdminRoute && <Footer />}
    </>
  )
}
export default App
