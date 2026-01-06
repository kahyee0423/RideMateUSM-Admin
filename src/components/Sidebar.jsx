import { NavLink, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    UserCheck,
    Ticket,
    CreditCard,
    LifeBuoy,
    Car,
    RefreshCw,
    Ban,
    LogOut
} from "lucide-react";

const Sidebar = () => {
    const navigate = useNavigate();
    const links = [
        { to: "/", icon: LayoutDashboard, label: "Dashboard" },
        { to: "/users", icon: Users, label: "User Management" },
        { to: "/blocklist", icon: Ban, label: "Blocklist" },
        { to: "/driver-applications", icon: UserCheck, label: "Driver Application" },
        { to: "/ride-tickets", icon: Ticket, label: "Ride Ticket" },
        { to: "/finance", icon: CreditCard, label: "Finance" },
        { to: "/membership-renewals", icon: RefreshCw, label: "Membership Renewal" },
        { to: "/support", icon: LifeBuoy, label: "Support" },
    ];

    const handleLogout = () => {
        if (window.confirm("Are you sure you want to logout?")) {
            localStorage.removeItem("isAdmin");
            localStorage.removeItem("adminName");
            localStorage.removeItem("adminId");
            navigate("/login");
        }
    };

    return (
        <div className="sidebar">
            <div className="logo">
                <Car size={32} />
                <span>RideMate Admin</span>
            </div>
            <nav className="nav-links">
                {links.map((link) => (
                    <NavLink
                        key={link.label}
                        to={link.to}
                        className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}
                    >
                        <link.icon size={20} />
                        <span>{link.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div style={{ padding: "0 1.5rem 1.5rem" }}>
                <button
                    onClick={handleLogout}
                    className="nav-item"
                    style={{
                        width: "100%",
                        border: "none",
                        background: "none",
                        color: "#ef4444",
                        cursor: "pointer",
                        justifyContent: "flex-start"
                    }}
                >
                    <LogOut size={20} />
                    <span>Logout</span>
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
