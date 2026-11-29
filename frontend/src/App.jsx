import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useParams, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import { WishlistProvider } from "./store";

const Products = lazy(() => import("./pages/Products"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Colours = lazy(() => import("./pages/Colours"));
const ColourDetail = lazy(() => import("./pages/ColourDetail"));
const Services = lazy(() => import("./pages/Services"));
const Gallery = lazy(() => import("./pages/Gallery"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Contact = lazy(() => import("./pages/Contact"));
const About = lazy(() => import("./pages/About"));
const Calculator = lazy(() => import("./pages/Calculator"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Location = lazy(() => import("./pages/Location"));
const Legal = lazy(() => import("./pages/Legal"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./admin/AdminApp"));

const Wishlist = lazy(() =>
  import("./pages/Wishlist").then((m) => ({ default: m.Wishlist }))
);

const Login = lazy(() =>
  import("./pages/Auth").then((m) => ({ default: m.Login }))
);

const Register = lazy(() =>
  import("./pages/Auth").then((m) => ({ default: m.Register }))
);

const VerifyOtp = lazy(() =>
  import("./pages/Auth").then((m) => ({ default: m.VerifyOtp }))
);

const Account = lazy(() =>
  import("./pages/Account").then((m) => ({ default: m.Account }))
);

function LangGuard() {
  const { lang } = useParams();
  if (lang !== "en" && lang !== "ta") return <NotFound />;
  return <Layout lang={lang} />;
}

function Legacy() {
  const { pathname, search } = useLocation();
  return <Navigate to={`/en${pathname}${search}`} replace />;
}

const Fallback = () => (
  <div className="container" style={{ padding: "4rem 0" }} aria-busy="true">
    <div className="skeleton" style={{ height: 200 }} />
  </div>
);

// Admin lives in its own <Routes> tree. In a single tree, public routes such as
// "/:lang/products", "/:lang/gallery" and "/:lang/blog" outrank "/admin/*" (React Router
// ranks "/:lang/products" higher than "/admin/*"), so /admin/products etc. rendered NotFound.
const isAdminPath = (p) => /^\/admin(\/|$)/i.test(p);

export default function App() {
  const { pathname } = useLocation();
  if (isAdminPath(pathname)) {
    return (
      <WishlistProvider>
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route path="/admin/*" element={<Admin />} />
          </Routes>
        </Suspense>
      </WishlistProvider>
    );
  }
  return (
    <WishlistProvider>
      <Suspense fallback={<Fallback />}>
        <Routes>
          <Route path="/" element={<Navigate to="/en" replace />} />

          <Route path="/:lang" element={<LangGuard />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />

            <Route path="products" element={<Products />} />
            <Route path="products/:slug" element={<ProductDetail />} />

            <Route path="colour-combinations" element={<Colours />} />
            <Route path="colour-combinations/:slug" element={<ColourDetail />} />

            <Route path="services" element={<Services />} />
            <Route path="services/:service" element={<Services />} />

            <Route path="gallery" element={<Gallery />} />
            <Route path="paint-calculator" element={<Calculator />} />

            <Route path="blog" element={<Blog />} />
            <Route path="blog/:slug" element={<BlogPost />} />

            <Route path="wishlist" element={<Wishlist />} />
            <Route path="locations/:slug" element={<Location />} />

            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />

            <Route path="contact" element={<Contact />} />

            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="verify-otp" element={<VerifyOtp />} />

            <Route path="account" element={<Account />} />

            <Route path="privacy" element={<Legal kind="privacy" />} />
            <Route path="terms" element={<Legal kind="terms" />} />

            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="*" element={<Legacy />} />
        </Routes>
      </Suspense>
    </WishlistProvider>
  );
}