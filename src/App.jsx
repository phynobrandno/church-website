import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

// Public website components
import Header from "./Components/Header";
import Hero from "./Components/Hero";
import Footer from "./Components/Footer";

// Public website pages
import Events from "./Pages/Users/Events";
import About from "./Pages/Users/About";
import Ministries from "./Pages/Users/Ministries";
import Sermons from "./Pages/Users/Sermons";
import News from "./Pages/Users/News";
import Visit from "./Pages/Users/Visit";
import Live from "./Pages/Users/Live";

// Admin authentication pages
import Login from "./Pages/Admin/Login";
import ResetPassword from "./Pages/Admin/ResetPassword";

// Admin dashboard
import Dashboard from "./Pages/Admin/Dashboard";

// Admin content management pages
import AdminAbout from "./Pages/Admin/AdminAbout";
import AdminEvents from "./Pages/Admin/AdminEvents";
import AdminLive from "./Pages/Admin/AdminLive";
import AdminMinistries from "./Pages/Admin/AdminMinistries";
import AdminNews from "./Pages/Admin/AdminNews";
import AdminSermons from "./Pages/Admin/AdminSermons";
import AdminVisit from "./Pages/Admin/AdminVisit";

import "./App.css";

// Fallback page
function PlaceholderPage({ title }) {
  return (
    <main className="placeholder-page">
      <span>GRACE LOVE INTERNATIONAL MINISTRIES</span>
      <h1>{title}</h1>
      <p>Welcome. We are preparing this page for you.</p>
    </main>
  );
}

// Application layout
function AppLayout() {
  const location = useLocation();

  // Hide the public header and footer on admin pages
  const isAdminPage = location.pathname.startsWith("/admin");

  return (
    <>
      {!isAdminPage && <Header />}

      <Routes>
        {/* PUBLIC HOMEPAGE */}
        <Route
          path="/"
          element={
            <>
              <Hero />
              <About />
              <Events />
              <Ministries />
              <Sermons />
              <News />
            </>
          }
        />

        {/* INDIVIDUAL PUBLIC PAGES */}
        <Route path="/about" element={<About />} />
        <Route path="/events" element={<Events />} />
        <Route path="/ministries" element={<Ministries />} />
        <Route path="/live" element={<Live />} />
        <Route path="/sermons" element={<Sermons />} />
        <Route path="/news" element={<News />} />
        <Route path="/visit" element={<Visit />} />

        {/* ADMIN AUTHENTICATION */}
        <Route path="/admin/login" element={<Login />} />
        <Route
          path="/admin/reset-password"
          element={<ResetPassword />}
        />

        {/* ADMIN DASHBOARD */}
        <Route path="/admin/dashboard" element={<Dashboard />} />

        {/* ADMIN CONTENT MANAGEMENT */}
        <Route path="/admin/about" element={<AdminAbout />} />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="/admin/live" element={<AdminLive />} />
        <Route
          path="/admin/ministries"
          element={<AdminMinistries />}
        />
        <Route path="/admin/news" element={<AdminNews />} />
        <Route path="/admin/sermons" element={<AdminSermons />} />
        <Route path="/admin/visit" element={<AdminVisit />} />

        {/* UNKNOWN ROUTES */}
        <Route
          path="*"
          element={<PlaceholderPage title="Page Not Found" />}
        />
      </Routes>

      {!isAdminPage && <Footer />}
    </>
  );
}

// Main application
export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
