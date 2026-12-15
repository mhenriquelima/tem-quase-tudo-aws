import { useEffect } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import PrivateRoute from './routes/PrivateRoute';
import AdminRoute from './routes/AdminRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Assistente from './components/Assistente';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Produtos from './pages/Produtos';
import ProdutoDetalhe from './pages/ProdutoDetalhe';
import Carrinho from './pages/Carrinho';
import Pedidos from './pages/Pedidos';
import PedidoDetalhe from './pages/PedidoDetalhe';
import ProdutosAdmin from './pages/admin/ProdutosAdmin';
import ComoFiz from './pages/ComoFiz';

function VoltarAoTopo() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <ToastProvider>
          <VoltarAoTopo />
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Produtos />} />
                <Route path="/produtos/:id" element={<ProdutoDetalhe />} />
                <Route path="/login" element={<Login />} />
                <Route path="/registro" element={<Registro />} />
                <Route path="/carrinho" element={<PrivateRoute><Carrinho /></PrivateRoute>} />
                <Route path="/pedidos" element={<PrivateRoute><Pedidos /></PrivateRoute>} />
                <Route path="/pedidos/:id" element={<PrivateRoute><PedidoDetalhe /></PrivateRoute>} />
                <Route path="/admin/produtos" element={<AdminRoute><ProdutosAdmin /></AdminRoute>} />
                <Route path="/como-fiz" element={<ComoFiz />} />
              </Routes>
            </main>
            <Footer />
            <Assistente />
          </div>
        </ToastProvider>
      </AuthProvider>
    </HashRouter>
  );
}
