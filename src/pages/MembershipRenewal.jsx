import { useState, useEffect } from "react";
import {
    collection,
    query,
    onSnapshot,
    doc,
    updateDoc,
    getDoc,
    Timestamp
} from "firebase/firestore";
import { db } from "../firebase";
import { Check, X, Car, RefreshCw, Calendar, User } from "lucide-react";
import { format } from "date-fns";

const MembershipRenewal = () => {
    const [renewals, setRenewals] = useState([]);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const q = collection(db, "membership");
        const unsub = onSnapshot(q, async (snapshot) => {
            const renewalData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Enrich with User Data
            const enrichedRenewals = await Promise.all(renewalData.map(async (renewal) => {
                try {
                    if (!renewal.userId) return renewal;
                    const userRef = doc(db, "users", renewal.userId);
                    const userSnap = await getDoc(userRef);
                    if (userSnap.exists()) {
                        const userData = userSnap.data();
                        return {
                            ...renewal,
                            userName: userData.name || userData.username || "Unknown",
                            userEmail: userData.email || "N/A",
                            currentExpiry: userData.driverExpiryDate
                        };
                    }
                } catch (err) {
                    console.error("Error fetching user for renewal:", renewal.id, err);
                }
                return renewal;
            }));

            setRenewals(enrichedRenewals);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    const handleAction = async (renewal, approve) => {
        try {
            const statusLabel = approve ? 'approved' : 'rejected';

            // 1. Update membership doc
            const renewalRef = doc(db, "membership", renewal.id);
            await updateDoc(renewalRef, {
                status: statusLabel,
                verifiedByAdmin: "ADMIN_ID", // Replace with actual admin ID if available
                verifiedAt: Timestamp.now()
            });

            // 2. If approved, calculate and update user's driverExpiryDate
            if (approve && renewal.userId) {
                const userRef = doc(db, "users", renewal.userId);
                const userSnap = await getDoc(userRef);

                if (userSnap.exists()) {
                    const userData = userSnap.data();
                    let currentExpiry = userData.driverExpiryDate ? userData.driverExpiryDate.toDate() : null;
                    const now = new Date();
                    let newExpiry;

                    // Logic: If active, add 30 days to current. If expired/null, add 30 days to NOW.
                    if (currentExpiry && currentExpiry > now) {
                        newExpiry = new Date(currentExpiry);
                        newExpiry.setDate(newExpiry.getDate() + 30);
                    } else {
                        newExpiry = new Date();
                        newExpiry.setDate(newExpiry.getDate() + 30);
                    }

                    await updateDoc(userRef, {
                        driverExpiryDate: Timestamp.fromDate(newExpiry),
                        membershipStatus: 'active' // Ensure active status
                    });

                    console.log(`Updated expiry for ${renewal.userId} to ${newExpiry}`);
                }
            }

            alert(`Renewal ${statusLabel} successfully.`);
        } catch (error) {
            console.error("Error processing renewal:", error);
            alert("Failed to process renewal.");
        }
    };

    const filteredRenewals = renewals.filter(r =>
        filter === "all" ? true : (r.status || 'reviewing') === filter
    );

    if (loading) return <div>Loading renewals...</div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1>Membership Renewals</h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Manage driver membership renewal requests.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', backgroundColor: 'var(--bg-card)', padding: '0.5rem', borderRadius: '0.75rem' }}>
                    {["all", "reviewing", "approved", "rejected"].map(s => (
                        <button
                            key={s}
                            onClick={() => setFilter(s)}
                            className="btn"
                            style={{
                                backgroundColor: filter === s ? 'var(--primary)' : 'transparent',
                                color: filter === s ? 'white' : 'var(--text-secondary)',
                                textTransform: 'capitalize',
                                padding: '0.5rem 1rem'
                            }}
                        >
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            {filteredRenewals.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <RefreshCw size={48} color="var(--text-secondary)" style={{ marginBottom: '1rem', opacity: 0.5 }} />
                    <p>No {filter !== "all" ? filter : ""} renewals found.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '1.5rem' }}>
                    {filteredRenewals.map((renewal) => (
                        <div key={renewal.id} className="card" style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '1.5rem',
                            borderLeft: `4px solid ${renewal.status === 'approved' ? '#10b981' : (renewal.status === 'reviewing' || !renewal.status) ? '#3b82f6' : '#ef4444'}`
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                                        <h3 style={{ fontSize: '1.25rem' }}>{renewal.userName || "Unknown Driver"}</h3>
                                        <span style={{
                                            fontSize: '0.65rem', padding: '0.2rem 0.5rem', borderRadius: '1rem',
                                            backgroundColor: renewal.status === 'approved' ? 'rgba(16, 185, 129, 0.1)' : (renewal.status === 'reviewing' || !renewal.status) ? 'rgba(59, 130, 246, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            color: renewal.status === 'approved' ? '#10b981' : (renewal.status === 'reviewing' || !renewal.status) ? '#3b82f6' : '#ef4444',
                                            textTransform: 'uppercase', fontWeight: 'bold'
                                        }}>
                                            {renewal.status || 'Reviewing'}
                                        </span>
                                    </div>
                                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{renewal.userEmail}</div>
                                </div>
                                {(renewal.status === 'reviewing' || !renewal.status) && (
                                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                                        <button
                                            onClick={() => handleAction(renewal, true)}
                                            className="btn btn-primary"
                                            style={{ backgroundColor: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                            <Check size={18} /> Approve
                                        </button>
                                        <button
                                            onClick={() => handleAction(renewal, false)}
                                            className="btn"
                                            style={{ backgroundColor: '#ef4444', color: 'white', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                            <X size={18} /> Reject
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Calendar size={16} /> Submitted: {renewal.createdAt?.toDate ? format(renewal.createdAt.toDate(), "dd MMM yyyy, HH:mm") : "N/A"}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <User size={16} /> Current Expiry: {renewal.currentExpiry?.toDate ? format(renewal.currentExpiry.toDate(), "dd MMM yyyy") : "N/A"}
                                </div>
                            </div>

                            <div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>Payment Proof</span>
                                {renewal.paymentProofUrl ? (
                                    <img
                                        src={renewal.paymentProofUrl}
                                        alt="Payment Receipt"
                                        onClick={() => window.open(renewal.paymentProofUrl, '_blank')}
                                        style={{ width: '100%', height: '150px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)' }}
                                    />
                                ) : (
                                    <div style={{ width: '100%', height: '150px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                        No Image
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MembershipRenewal;
