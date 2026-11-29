import AdminHeader from "../../Components/AdminHeader";
import Footer from "../../Components/Footer";
import "./Dashboard.css";

function Dashboard() {
  return (
    <div className="admin-dashboard">
      <AdminHeader />

      <main className="admin-dashboard-main">
        <section className="admin-dashboard-welcome">
          <p className="admin-dashboard-eyebrow">
            GRACE LOVE INTERNATIONAL MINISTRIES
          </p>

          <h1>Admin Dashboard</h1>

          <p className="admin-dashboard-description">
            Welcome to your administration panel. Manage your church
            activities and keep everything organized in one place.
          </p>
        </section>

        <section className="admin-dashboard-cards">
          <article className="admin-dashboard-card">
            <span className="admin-dashboard-icon">✦</span>
            <h2>Church Activities</h2>
            <p>Manage and organize church activities and programs.</p>
          </article>

          <article className="admin-dashboard-card">
            <span className="admin-dashboard-icon">♧</span>
            <h2>Members</h2>
            <p>Keep church member information organized.</p>
          </article>

          <article className="admin-dashboard-card">
            <span className="admin-dashboard-icon">▤</span>
            <h2>Announcements</h2>
            <p>Prepare important updates for your congregation.</p>
          </article>
        </section>
      </main>

    </div>
  );
}

export default Dashboard;
