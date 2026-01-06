import { useState, useEffect } from "react";
import { collection, onSnapshot, query, orderBy, doc, deleteDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import {
    Calendar,
    MapPin,
    User,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Users,
    Eye,
    Trash2,
    X,
    TrendingUp,
    Shield
} from "lucide-react";
import { format } from "date-fns";

const RideTicket = () => {
    const [tickets, setTickets] = useState([]);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        // Fetch from 'tickets' collection (confirmed plural in backend)
        const q = query(collection(db, "tickets"), orderBy("timeCreated", "desc"));
        const unsub = onSnapshot(q, async (snapshot) => {
            const ticketData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Enrich each ticket with creator and passenger info
            const enrichedTickets = await Promise.all(ticketData.map(async (ticket) => {
                let creatorName = "Unknown User";
                let enrichedPassengers = [];

                try {
                    // 1. Fetch Creator Info
                    const userRef = doc(db, "users", ticket.uid);
                    const userSnap = await getDoc(userRef);
                    if (userSnap.exists()) {
                        const userData = userSnap.data();
                        creatorName = userData.name || userData.username || "Unknown";
                    }

                    // 2. Fetch Passenger Names
                    enrichedPassengers = await Promise.all((ticket.passengers || []).map(async (p) => {
                        try {
                            const pRef = doc(db, "users", p.uid);
                            const pSnap = await getDoc(pRef);
                            if (pSnap.exists()) {
                                return {
                                    ...p,
                                    name: pSnap.data().name || pSnap.data().username || "Unknown"
                                };
                            }
                        } catch (err) {
                            console.error("Error fetching passenger:", p.uid, err);
                        }
                        return { ...p, name: "Unknown Passenger" };
                    }));

                } catch (err) {
                    console.error("Error enriching ticket:", ticket.id, err);
                }

                return {
                    ...ticket,
                    creatorName,
                    passengers: enrichedPassengers
                };
            }));

            setTickets(enrichedTickets);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    const deleteTicket = async (id) => {
        if (window.confirm("Are you sure you want to delete this ticket?")) {
            await deleteDoc(doc(db, "tickets", id));
        }
    };

    const filteredTickets = filter === "all"
        ? tickets
        : tickets.filter(t => {
            if (filter === "active") return ["pending", "accepted", "started", "ongoing", "scheduled"].includes(t.status);
            return t.status === filter;
        });

    const getStatusStyle = (status) => {
        const s = status?.toLowerCase();
        if (["completed"].includes(s)) return { bg: "rgba(16, 185, 129, 0.1)", color: "#10b981", icon: CheckCircle2, label: "Completed" };
        if (["cancelled", "rejected"].includes(s)) return { bg: "rgba(239, 68, 68, 0.1)", color: "#ef4444", icon: XCircle, label: "Cancelled" };
        if (["pending", "accepted", "scheduled"].includes(s)) return { bg: "rgba(245, 158, 11, 0.1)", color: "#f59e0b", icon: Clock, label: "Ongoing" };
        if (["started", "ongoing"].includes(s)) return { bg: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", icon: TrendingUp, label: "In Progress" };
        return { bg: "rgba(148, 163, 184, 0.1)", color: "#94a3b8", icon: AlertCircle, label: status };
    };

    if (loading) return <div>Loading tickets...</div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1>Ride Tickets</h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Track and manage all ride requests and schedules.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {["all", "active", "completed", "cancelled"].map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className="btn"
                            style={{
                                textTransform: 'capitalize',
                                backgroundColor: filter === f ? 'var(--primary)' : 'var(--bg-card)',
                                color: filter === f ? 'white' : 'var(--text-secondary)',
                                border: '1px solid var(--border-color)',
                                padding: '0.5rem 1rem'
                            }}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                {filteredTickets.map((ticket) => {
                    const statusCfg = getStatusStyle(ticket.status);
                    const StatusIcon = statusCfg.icon;
                    return (
                        <div key={ticket.id} className="card" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '2rem', alignItems: 'center' }}>
                            <div style={{
                                padding: '1rem',
                                backgroundColor: statusCfg.bg,
                                borderRadius: '0.75rem',
                                color: statusCfg.color,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <StatusIcon size={32} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '1.5rem' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                                        <MapPin size={12} /> Route
                                    </div>
                                    <div style={{ fontWeight: '600', marginTop: '0.25rem' }}>
                                        {ticket.pickup?.locationName || "N/A"}
                                        <span style={{ margin: '0 0.5rem', color: 'var(--text-secondary)' }}>→</span>
                                        {ticket.destination?.locationName || "N/A"}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                                        <Calendar size={12} /> Scheduled
                                    </div>
                                    <div style={{ fontWeight: '500', marginTop: '0.25rem' }}>
                                        {ticket.selectedTime?.toDate ? format(ticket.selectedTime.toDate(), "dd MMM, p") : "N/A"}
                                    </div>
                                </div>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                                        <User size={12} /> Creator
                                    </div>
                                    <div style={{ fontWeight: '500', marginTop: '0.25rem' }}>
                                        {ticket.creatorName || "Anonymous"}
                                        <span style={{ marginLeft: '0.5rem', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>({ticket.creatorRole})</span>
                                    </div>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--primary)' }}>RM {parseFloat(ticket.price || 0).toFixed(2)}</div>
                                    <div style={{
                                        fontSize: '0.65rem',
                                        padding: '0.2rem 0.5rem',
                                        borderRadius: '1rem',
                                        backgroundColor: statusCfg.bg,
                                        color: statusCfg.color,
                                        display: 'inline-block',
                                        marginTop: '0.25rem',
                                        textTransform: 'uppercase',
                                        fontWeight: '800',
                                        letterSpacing: '0.05em'
                                    }}>
                                        {statusCfg.label}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        onClick={() => { setSelectedTicket(ticket); setIsModalOpen(true); }}
                                        className="btn"
                                        style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '0.5rem' }}
                                    >
                                        <Eye size={18} />
                                    </button>
                                    <button
                                        onClick={() => deleteTicket(ticket.id)}
                                        className="btn"
                                        style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '0.5rem' }}
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Ticket Detail Modal */}
            {isModalOpen && selectedTicket && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                    backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center',
                    alignItems: 'center', zIndex: 1000, padding: '2rem'
                }}>
                    <div className="card" style={{
                        width: '100%', maxWidth: '700px',
                        position: 'relative', border: '1px solid var(--border-color)',
                        backgroundColor: '#111827', padding: '2.5rem'
                    }}>
                        <button
                            onClick={() => setIsModalOpen(false)}
                            style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                        >
                            <X size={24} />
                        </button>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '2.5rem' }}>
                            <div>
                                <h2 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '0.5rem' }}>Ticket #{selectedTicket.id.slice(0, 8)}</h2>
                                <p style={{ color: 'var(--text-secondary)' }}>Created on {selectedTicket.timeCreated?.toDate ? format(selectedTicket.timeCreated.toDate(), "PPP p") : "N/A"}</p>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '2rem', fontWeight: '900', color: 'var(--primary)' }}>RM {parseFloat(selectedTicket.price || 0).toFixed(2)}</div>
                                <div style={{
                                    padding: '0.4rem 1rem', borderRadius: '2rem',
                                    backgroundColor: getStatusStyle(selectedTicket.status).bg,
                                    color: getStatusStyle(selectedTicket.status).color,
                                    fontSize: '0.875rem', fontWeight: '700', textTransform: 'uppercase'
                                }}>
                                    {selectedTicket.status}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem' }}>
                            <div>
                                <h3 style={{ fontSize: '1rem', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <MapPin size={18} /> Ride Details
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                    <div style={{ position: 'relative', paddingLeft: '1.5rem', borderLeft: '2px dashed #334155' }}>
                                        <div style={{ position: 'absolute', top: 0, left: '-6px', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#3b82f6' }}></div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>PICKUP</div>
                                        <div style={{ fontWeight: '600' }}>{selectedTicket.pickup?.locationName || "N/A"}</div>
                                    </div>
                                    <div style={{ position: 'relative', paddingLeft: '1.5rem' }}>
                                        <div style={{ position: 'absolute', top: 0, left: '-6px', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ef4444' }}></div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>DESTINATION</div>
                                        <div style={{ fontWeight: '600' }}>{selectedTicket.destination?.locationName || "N/A"}</div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h3 style={{ fontSize: '1rem', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Users size={18} /> Passengers & Capacity
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '0.5rem' }}>
                                        <span style={{ color: 'var(--text-secondary)' }}>Available Seats</span>
                                        <span style={{ fontWeight: '700' }}>{selectedTicket.availableSpace} seats</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '0.5rem' }}>
                                        <span style={{ color: 'var(--text-secondary)' }}>Share Ride</span>
                                        <span style={{ color: selectedTicket.isShareRide ? '#10b981' : '#ef4444', fontWeight: '700' }}>{selectedTicket.isShareRide ? "YES" : "NO"}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '0.5rem' }}>
                                        <span style={{ color: 'var(--text-secondary)' }}>Points Redeemed</span>
                                        <span>{selectedTicket.isRedeemPoint ? "YES" : "NO"}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginTop: '2.5rem', paddingTop: '2rem', borderTop: '1px solid #334155' }}>
                            <h3 style={{ fontSize: '1rem', color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Shield size={18} /> Occupants ({selectedTicket.passengers?.length || 0})
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                                {selectedTicket.passengers?.map((p, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#1f2937', borderRadius: '0.75rem' }}>
                                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#4b5563', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem' }}>
                                            {p.name?.charAt(0) || "P"}
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '0.875rem', fontWeight: '600' }}>{p.name || "Passenger"}</div>
                                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Seat Reserved</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RideTicket;
