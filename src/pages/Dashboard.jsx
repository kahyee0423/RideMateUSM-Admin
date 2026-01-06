import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    collection,
    query,
    where,
    onSnapshot
} from "firebase/firestore";
import { db } from "../firebase";
import {
    Users,
    UserCheck,
    Ticket,
    DollarSign,
    AlertCircle
} from "lucide-react";
import {
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line
} from "recharts";


const StatCard = ({ title, value, icon: Icon, color }) => (
    <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="stat-label">{title}</span>
            <div style={{ padding: '0.5rem', backgroundColor: `${color}15`, borderRadius: '0.5rem' }}>
                <Icon size={20} color={color} />
            </div>
        </div>
        <div className="stat-value">{value}</div>
    </div>
);

const Dashboard = () => {
    const navigate = useNavigate();


    const [stats, setStats] = useState({
        totalUsers: 0,
        approvedDrivers: 0,
        rideTickets: {
            scheduled: 0,
            completed: 0,
            cancelled: 0
        },
        revenue: 0,
        pendingDrivers: 0,
        unresolvedReports: 0
    });
    const [weeklyTrends, setWeeklyTrends] = useState([]);
    const [topRoutes, setTopRoutes] = useState([]);

    useEffect(() => {
        // Real-time listeners for stats
        const unsubUsers = onSnapshot(collection(db, "users"), (snapshot) => {
            setStats(prev => ({ ...prev, totalUsers: snapshot.size }));
        });

        const qApproved = query(collection(db, "users"), where("driverStatus", "==", "approved"));
        const unsubApproved = onSnapshot(qApproved, (snapshot) => {
            setStats(prev => ({ ...prev, approvedDrivers: snapshot.size }));
        });

        const unsubTickets = onSnapshot(collection(db, "tickets"), (snapshot) => {
            let scheduled = 0, completed = 0, cancelled = 0, revenue = 0;
            const daysCount = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
            const routesCount = {};

            snapshot.forEach(doc => {
                const data = doc.data();
                // Status counts
                if (data.status === "scheduled" || data.status === "pending" || data.status === "accepted" || data.status === "started" || data.status === "ongoing") scheduled++;
                if (data.status === "completed") {
                    completed++;
                    revenue += parseFloat(data.price || 0);
                }
                if (data.status === "cancelled") cancelled++;

                // Trends calculation (based on timeCreated)
                const time = data.timeCreated?.toDate();
                if (time) {
                    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][time.getDay()];
                    daysCount[day]++;
                }

                // Top Routes calculation
                if (data.pickup?.locationName && data.destination?.locationName) {
                    const route = `${data.pickup.locationName} → ${data.destination.locationName}`;
                    routesCount[route] = (routesCount[route] || 0) + 1;
                }
            });

            setStats(prev => ({
                ...prev,
                rideTickets: { scheduled, completed, cancelled },
                revenue
            }));

            // Format trends for chart
            const weekOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
            setWeeklyTrends(weekOrder.map(day => ({ name: day, rides: daysCount[day] })));

            // Format top routes
            const sortedRoutes = Object.entries(routesCount)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([name, count]) => ({ name, count }));
            setTopRoutes(sortedRoutes);
        });

        // Pending Verifications (Source: driver_applications)
        const qPending = query(collection(db, "driver_applications"), where("status", "==", "pending"));
        const unsubPending = onSnapshot(qPending, (snapshot) => {
            setStats(prev => ({ ...prev, pendingDrivers: snapshot.size }));
        });

        // Unresolved reports (Source: feedbacks)
        const qReports = query(collection(db, "feedbacks"), where("status", "==", "pending"));
        const unsubReports = onSnapshot(qReports, (snapshot) => {
            setStats(prev => ({ ...prev, unresolvedReports: snapshot.size }));
        });

        return () => {
            unsubUsers();
            unsubApproved();
            unsubTickets();
            unsubPending();
            unsubReports();
        };
    }, []);

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1>System Overview</h1>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    Live Monitoring Active
                </div>
            </div>

            <div className="stats-grid">
                <StatCard title="Total Users" value={stats.totalUsers} icon={Users} color="#3b82f6" />
                <StatCard title="Approved Drivers" value={stats.approvedDrivers} icon={UserCheck} color="#10b981" />
                <StatCard title="Active Tickets" value={stats.rideTickets.scheduled} icon={Ticket} color="#f59e0b" />
                <StatCard title="Total Revenue" value={`RM ${stats.revenue.toFixed(2)}`} icon={DollarSign} color="#8b5cf6" />
                <StatCard title="Pending Verifications" value={stats.pendingDrivers} icon={AlertCircle} color="#ef4444" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
                <div className="card">
                    <h3 style={{ marginBottom: '1.5rem' }}>Weekly Ride Trends</h3>
                    <div style={{ height: '300px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={weeklyTrends}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                <XAxis dataKey="name" stroke="#94a3b8" />
                                <YAxis stroke="#94a3b8" />
                                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                                <Line type="monotone" dataKey="rides" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 5 }} activeDot={{ r: 8 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <h3 style={{ marginBottom: '1.5rem' }}>Top Ride Routes</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {topRoutes.length > 0 ? topRoutes.map((route, i) => (
                            <div key={i} style={{ borderBottom: i < topRoutes.length - 1 ? '1px solid var(--border-color)' : 'none', paddingBottom: '0.75rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                                    <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>{route.name}</span>
                                    <span style={{ color: '#3b82f6', fontWeight: '700' }}>{route.count}</span>
                                </div>
                                <div style={{ width: '100%', backgroundColor: '#334155', height: '6px', borderRadius: '3px' }}>
                                    <div style={{ width: `${(route.count / topRoutes[0].count) * 100}%`, backgroundColor: '#3b82f6', height: '100%', borderRadius: '3px' }}></div>
                                </div>
                            </div>
                        )) : (
                            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>No route data available</p>
                        )}
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                <div className="card">
                    <h3 style={{ marginBottom: '1.5rem' }}>Pending Actions</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '0.75rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <AlertCircle color="#ef4444" size={24} />
                                <div>
                                    <div style={{ fontWeight: '600', color: '#ef4444' }}>Driver Verifications</div>
                                    <div style={{ fontSize: '0.75rem', color: 'rgba(239, 68, 68, 0.8)' }}>{stats.pendingDrivers} applications waiting</div>
                                </div>
                            </div>
                            <button onClick={() => navigate('/driver-applications')} className="btn btn-primary" style={{ backgroundColor: '#ef4444', fontSize: '0.75rem' }}>Review All</button>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: '0.75rem', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <AlertCircle color="#f59e0b" size={24} />
                                <div>
                                    <div style={{ fontWeight: '600', color: '#f59e0b' }}>Unresolved Reports</div>
                                    <div style={{ fontSize: '0.75rem', color: 'rgba(245, 158, 11, 0.8)' }}>{stats.unresolvedReports} unresolved issues</div>
                                </div>
                            </div>
                            <button onClick={() => navigate('/support')} className="btn" style={{ backgroundColor: '#f59e0b', color: 'white', fontSize: '0.75rem' }}>View Reports</button>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <h3 style={{ marginBottom: '1rem' }}>Ticket Distribution</h3>
                    <div style={{ marginTop: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.875rem' }}>Scheduled / Ongoing</span>
                            <span style={{ fontWeight: '700' }}>{stats.rideTickets.scheduled}</span>
                        </div>
                        <div style={{ width: '100%', backgroundColor: '#334155', height: '10px', borderRadius: '5px', marginBottom: '1.25rem' }}>
                            <div style={{ width: `${(stats.rideTickets.scheduled / (stats.rideTickets.scheduled + stats.rideTickets.completed + stats.rideTickets.cancelled || 1)) * 100}%`, backgroundColor: '#f59e0b', height: '100%', borderRadius: '5px' }}></div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.875rem' }}>Completed</span>
                            <span style={{ fontWeight: '700' }}>{stats.rideTickets.completed}</span>
                        </div>
                        <div style={{ width: '100%', backgroundColor: '#334155', height: '10px', borderRadius: '5px', marginBottom: '1.25rem' }}>
                            <div style={{ width: `${(stats.rideTickets.completed / (stats.rideTickets.scheduled + stats.rideTickets.completed + stats.rideTickets.cancelled || 1)) * 100}%`, backgroundColor: '#10b981', height: '100%', borderRadius: '5px' }}></div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.875rem' }}>Cancelled</span>
                            <span style={{ fontWeight: '700' }}>{stats.rideTickets.cancelled}</span>
                        </div>
                        <div style={{ width: '100%', backgroundColor: '#334155', height: '10px', borderRadius: '5px' }}>
                            <div style={{ width: `${(stats.rideTickets.cancelled / (stats.rideTickets.scheduled + stats.rideTickets.completed + stats.rideTickets.cancelled || 1)) * 100}%`, backgroundColor: '#ef4444', height: '100%', borderRadius: '5px' }}></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
