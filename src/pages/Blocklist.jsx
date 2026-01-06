import { useState, useEffect } from "react";
import { collection, onSnapshot, doc, deleteDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Ban, Unlock, AlertTriangle, X } from "lucide-react";
import { format } from "date-fns";

const Blocklist = () => {
    const [blockedUsers, setBlockedUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        const unsub = onSnapshot(collection(db, "blocklist"), (snapshot) => {
            const list = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            // Sort by timestamp if available
            list.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
            setBlockedUsers(list);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    const handleUnblock = async (studentId, studentName) => {
        if (!window.confirm(`Are you sure you want to unblock ${studentName || studentId}?`)) return;

        try {
            // 1. Remove from blocklist
            await deleteDoc(doc(db, "blocklist", studentId));

            // 2. Update users collection status
            // Note: We try to update 'users' but if the doc doesn't exist (e.g. deleted), we might need to check. 
            // Assuming user exists based on blocklist entry.
            const userRef = doc(db, "users", studentId);
            await updateDoc(userRef, {
                status: "active" // or simply remove the status field if 'active' is default
            });

            alert(`User ${studentName} has been unblocked.`);
        } catch (error) {
            console.error("Error unblocking user:", error);
            alert("Failed to unblock user.");
        }
    };

    const filteredUsers = blockedUsers.filter(user => {
        const term = searchTerm.toLowerCase();
        return (
            (user.id || "").toLowerCase().includes(term) ||
            (user.reason || "").toLowerCase().includes(term) ||
            (user.blockedBy || "").toLowerCase().includes(term)
        );
    });

    if (loading) return <div>Loading blocklist...</div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1>Blocklist</h1>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div className="card" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ef4444' }}>
                        <Ban size={18} />
                        Total Blocked: {blockedUsers.length}
                    </div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: '1.5rem' }}>
                <input
                    type="text"
                    placeholder="Search by ID, Reason, or Admin..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-main)',
                        color: 'white'
                    }}
                />
            </div>

            <div className="card" style={{ overflowX: 'auto' }}>
                {filteredUsers.length === 0 ? (
                    <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                            <Unlock size={32} color="#10b981" />
                        </div>
                        <p>{blockedUsers.length === 0 ? "No active blocks found." : "No blocks match your search."}</p>
                    </div>
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                                <th style={{ padding: '1rem' }}>Student ID</th>
                                <th style={{ padding: '1rem' }}>Reason</th>
                                <th style={{ padding: '1rem' }}>Date Blocked</th>
                                <th style={{ padding: '1rem' }}>Blocked By</th>
                                <th style={{ padding: '1rem', textAlign: 'right' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map((user) => (
                                <tr key={user.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                    <td style={{ padding: '1rem', fontWeight: '500' }}>{user.id}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <AlertTriangle size={14} color="#f59e0b" />
                                            {user.reason || "No reason provided"}
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                                        {user.timestamp?.toDate ? format(user.timestamp.toDate(), "PPP p") : "N/A"}
                                    </td>
                                    <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                        {user.blockedBy || "Admin"}
                                    </td>
                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                        <button
                                            onClick={() => handleUnblock(user.id, user.id)} // Pass ID as name if name not stored in blocklist
                                            className="btn"
                                            style={{
                                                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                                color: '#10b981',
                                                padding: '0.5rem 1rem',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '0.5rem'
                                            }}
                                        >
                                            <Unlock size={16} /> Unblock
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default Blocklist;
