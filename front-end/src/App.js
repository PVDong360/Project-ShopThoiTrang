import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import Register       from "./pages/Register";
import Login          from "./pages/Login";
import Home           from "./pages/Home";
import Fashion        from "./pages/Fashion";
import Material       from "./pages/Material";
import Profile        from "./pages/Profile";
import Orders         from "./pages/Orders";
import Wishlist       from "./pages/Wishlist";
import SellerLayout   from "./pages/seller/SellerLayout";
import SellerDashboard  from "./pages/seller/SellerDashboard";
import SellerAddProduct from "./pages/seller/SellerAddProduct";

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || "";

function PublicRoute({ children }) {
    const token = localStorage.getItem("cst_token");
    if (token) return <Navigate to="/" replace />;
    return children;
}

function PrivateRoute({ children }) {
    const token = localStorage.getItem("cst_token");
    if (!token) return <Navigate to="/login" replace />;
    return children;
}

function SellerRoute({ children }) {
    const token = localStorage.getItem("cst_token");
    if (!token) return <Navigate to="/login" replace />;
    const user = JSON.parse(localStorage.getItem("cst_user") || "{}");
    if (user.role_id !== 2) return <Navigate to="/home" replace />;
    return children;
}

function App() {
    return (
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
            <BrowserRouter>
                <Routes>
                    {/* Public */}
                    <Route path="/"         element={<Home />} />
                    <Route path="/home"     element={<Home />} />
                    <Route path="/fashion"  element={<Fashion />} />
                    <Route path="/material" element={<Material />} />
                    <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
                    <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

                    {/* Private */}
                    <Route path="/profile"  element={<PrivateRoute><Profile /></PrivateRoute>} />
                    <Route path="/orders"   element={<PrivateRoute><Orders /></PrivateRoute>} />
                    <Route path="/wishlist" element={<PrivateRoute><Wishlist /></PrivateRoute>} />

                    {/* Seller */}
                    <Route path="/seller" element={<SellerRoute><SellerLayout /></SellerRoute>}>
                        <Route index            element={<SellerDashboard />} />
                        <Route path="products"  element={<SellerAddProduct />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </GoogleOAuthProvider>
    );
}

export default App;