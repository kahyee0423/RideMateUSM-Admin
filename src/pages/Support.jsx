import { useState, useEffect } from "react";
import { collection, onSnapshot, doc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { MessageSquare, AlertTriangle, CheckCircle, User } from "lucide-react";
import { format } from "date-fns";

const Support = () => {
    const [feedbacks, setFeedbacks] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [statusFilter, setStatusFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");

    useEffect(() => {
        const unsub = onSnapshot(collection(db, "feedbacks"), async (snapshot) => {
            const rawList = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Enrich with user data
            const enrichedList = await Promise.all(rawList.map(async (item) => {
                if (item.userId) {
                    try {
                        const userSnap = await getDoc(doc(db, "users", item.userId));
                        if (userSnap.exists()) {
                            const userData = userSnap.data();
                            return {
                                ...item,
                                userName: userData.name || userData.username || item.userName,
                                userEmail: userData.email || item.userEmail
                            };
                        }
                    } catch (error) {
                        console.error(`Error fetching user for feedback ${item.id}:`, error);
                    }
                }
                return item;
            }));

            // Sort: Newest first (using submittedAt)
            enrichedList.sort((a, b) => (b.submittedAt?.seconds || 0) - (a.submittedAt?.seconds || 0));
            setFeedbacks(enrichedList);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    const markAsResolved = async (feedbackId) => {
        try {
            await updateDoc(doc(db, "feedbacks", feedbackId), {
                status: "resolved",
                resolvedAt: new Date()
            });
        } catch (error) {
            console.error("Error resolving feedback:", error);
        }
    };

    const filteredFeedbacks = feedbacks.filter(f => {
        const matchesStatus = statusFilter === "all" ? true : (f.status || "pending") === statusFilter;
        // Exact match for category or "Other" handling
        const matchesCategory = categoryFilter === "all" ? true : (f.category || "Other") === categoryFilter;
        return matchesStatus && matchesCategory;
    });

    if (loading) return <div>Loading feedback data...</div>;

    const categories = [
        "Services Issue",
        "Driver Attitude",
        "Sexual Harassment / Harm",
        "Safety Concern",
        "System / App Issue",
        "Suggestion / Improvement",
        "Other"
    ];

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1>Support & Feedback</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>User feedback and issue reports.</p>
                </div>
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '0.5rem', backgroundColor: 'var(--bg-card)', padding: '0.4rem', borderRadius: '0.5rem' }}>
                    {["all", "pending", "resolved"].map(s => (
                        <button
                            key={s}
                            onClick={() => setStatusFilter(s)}
                            className="btn"
                            style={{
                                backgroundColor: statusFilter === s ? 'var(--primary)' : 'transparent',
                                color: statusFilter === s ? 'white' : 'var(--text-secondary)',
                                textTransform: 'capitalize',
                                padding: '0.4rem 1rem',
                                fontSize: '0.875rem'
                            }}
                        >
                            {s}
                        </button>
                    ))}
                </div>

                <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    style={{
                        padding: '0.4rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-card)',
                        color: 'white'
                    }}
                >
                    <option value="all">All Categories</option>
                    {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                    ))}
                </select>
            </div>

            {filteredFeedbacks.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <MessageSquare size={48} color="var(--text-secondary)" style={{ marginBottom: '1rem', opacity: 0.5 }} />
                    <p>No feedback found.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr)', gap: '1rem' }}>
                    {filteredFeedbacks.map(item => {
                        const isEmergency = ["Sexual Harassment / Harm", "Safety Concern"].includes(item.category);
                        return (
                            <div key={item.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderLeft: `4px solid ${item.status === 'resolved' ? '#10b981' : (isEmergency ? '#ef4444' : '#f59e0b')}` }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{ padding: '0.5rem', borderRadius: '50%', backgroundColor: isEmergency ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)', color: isEmergency ? '#ef4444' : '#3b82f6' }}>
                                            {isEmergency ? <AlertTriangle size={18} /> : <MessageSquare size={18} />}
                                        </div>
                                        <div>
                                            <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>{item.category || "General Feedback"}</h3>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                                {item.submittedAt?.toDate ? format(item.submittedAt.toDate(), "PPP p") : "Unknown Date"}
                                            </div>
                                        </div>
                                    </div>
                                    <span style={{
                                        fontSize: '0.65rem', padding: '0.2rem 0.5rem', borderRadius: '1rem',
                                        backgroundColor: item.status === 'resolved' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                        color: item.status === 'resolved' ? '#10b981' : '#f59e0b',
                                        textTransform: 'uppercase', fontWeight: 'bold'
                                    }}>
                                        {item.status || "pending"}
                                    </span>
                                </div>

                                <div style={{ fontSize: '0.9rem' }}>
                                    {item.issue && <div style={{ fontWeight: '500', marginBottom: '0.25rem', color: 'var(--text-primary)' }}>Issue: {item.issue}</div>}
                                    <p style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                                        {item.description || "No description provided."}
                                    </p>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                        <User size={14} />
                                        <span>{item.userName || item.userEmail || "Anonymous"}</span>
                                    </div>

                                    {(!item.status || item.status === "pending") && (
                                        <button
                                            onClick={() => markAsResolved(item.id)}
                                            className="btn"
                                            style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                        >
                                            <CheckCircle size={14} /> Resolve
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default Support;
