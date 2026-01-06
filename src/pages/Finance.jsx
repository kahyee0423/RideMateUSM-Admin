import { useState, useEffect } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { DollarSign, TrendingUp, CreditCard, ArrowUpRight } from "lucide-react";

const Finance = () => {
    const [financeData, setFinanceData] = useState({
        ridePayments: 0,
        membershipFees: 0,
        recentTransactions: []
    });
    const [loading, setLoading] = useState(true);

    // Filters
    const [typeFilter, setTypeFilter] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        // Fetch ride payments from completed tickets
        const qTickets = query(collection(db, "tickets"), where("status", "==", "completed"));
        const unsubTickets = onSnapshot(qTickets, (snapshot) => {
            let total = 0;
            const transactions = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                const price = parseFloat(data.price || 0);
                total += price;
                transactions.push({
                    id: doc.id,
                    type: "Ride Payment",
                    amount: price,
                    date: data.timeCreated?.toDate() || new Date(),
                    user: data.creatorName || "Student"
                });
            });
            setFinanceData(prev => ({
                ...prev,
                ridePayments: total,
                recentTransactions: [...transactions, ...prev.recentTransactions.filter(t => t.type !== "Ride Payment")].sort((a, b) => b.date - a.date)
            }));
        });

        // Fetch membership fees from approved driver applications
        const qApps = query(collection(db, "driver_applications"), where("status", "==", "approved"));
        const unsubApps = onSnapshot(qApps, (snapshot) => {
            let total = 0;
            const transactions = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                const fee = 10.00; // Fixed membership fee RM 10
                total += fee;
                transactions.push({
                    id: doc.id,
                    type: "Membership Fee",
                    amount: fee,
                    date: data.submittedAt?.toDate() || new Date(),
                    user: data.uid // Would prefer username if available
                });
            });
            setFinanceData(prev => ({
                ...prev,
                membershipFees: total,
                recentTransactions: [...transactions, ...prev.recentTransactions.filter(t => t.type !== "Membership Fee")].sort((a, b) => b.date - a.date)
            }));
            setLoading(false);
        });

        return () => {
            unsubTickets();
            unsubApps();
        };
    }, []);

    const filteredTransactions = financeData.recentTransactions.filter(tx => {
        const matchesType = typeFilter === "all" ? true : tx.type === typeFilter;
        const matchesSearch = (tx.user?.toLowerCase() || "").includes(searchTerm.toLowerCase());
        return matchesType && matchesSearch;
    });

    if (loading) return <div>Loading financial data...</div>;

    const totalRevenue = financeData.ridePayments + financeData.membershipFees;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1>Financial Overview</h1>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    {["all", "Ride Payment", "Membership Fee"].map(t => (
                        <button
                            key={t}
                            onClick={() => setTypeFilter(t)}
                            className="btn"
                            style={{
                                backgroundColor: typeFilter === t ? 'var(--primary)' : 'var(--bg-card)',
                                color: typeFilter === t ? 'white' : 'var(--text-secondary)',
                                textTransform: 'capitalize'
                            }}
                        >
                            {t}
                        </button>
                    ))}
                </div>
            </div>

            <div className="stats-grid">
                <StatCard title="Total Revenue" value={`RM ${totalRevenue.toFixed(2)}`} icon={DollarSign} color="#10b981" />
                <StatCard title="Ride Earnings" value={`RM ${financeData.ridePayments.toFixed(2)}`} icon={TrendingUp} color="#3b82f6" />
                <StatCard title="Membership Fees" value={`RM ${financeData.membershipFees.toFixed(2)}`} icon={CreditCard} color="#8b5cf6" />
            </div>

            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h3>Recent Transactions</h3>
                    <input
                        type="text"
                        placeholder="Search user..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            padding: '0.4rem 0.8rem',
                            borderRadius: '0.4rem',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-main)',
                            color: 'white'
                        }}
                    />
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                                <th style={{ padding: '1rem' }}>Transaction ID</th>
                                <th style={{ padding: '1rem' }}>Type</th>
                                <th style={{ padding: '1rem' }}>User</th>
                                <th style={{ padding: '1rem' }}>Date</th>
                                <th style={{ padding: '1rem' }}>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTransactions.slice(0, 10).map((tx) => (
                                <tr key={tx.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                    <td style={{ padding: '1rem', fontFamily: 'monospace', fontSize: '0.875rem' }}>{tx.id.substring(0, 8)}...</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span style={{
                                            padding: '0.25rem 0.5rem',
                                            borderRadius: '0.25rem',
                                            backgroundColor: tx.type === "Ride Payment" ? 'rgba(59, 130, 246, 0.1)' : 'rgba(139, 92, 246, 0.1)',
                                            color: tx.type === "Ride Payment" ? '#3b82f6' : '#8b5cf6',
                                            fontSize: '0.75rem',
                                            fontWeight: '600'
                                        }}>
                                            {tx.type}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem' }}>{tx.user}</td>
                                    <td style={{ padding: '1rem' }}>{tx.date.toLocaleDateString()}</td>
                                    <td style={{ padding: '1rem', fontWeight: '700', color: '#10b981' }}>+RM {tx.amount.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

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

export default Finance;
