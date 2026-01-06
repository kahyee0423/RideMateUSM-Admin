import { useState, useEffect } from "react";
import {
    collection,
    query,
    where,
    onSnapshot,
    doc,
    updateDoc,
    getDocs,
    getDoc
} from "firebase/firestore";
import { db } from "../firebase";
import { Check, X, Car, Mail, Phone, FileText, User, BadgeInfo } from "lucide-react";
import { format } from "date-fns";

const DriverApplication = () => {
    const [applications, setApplications] = useState([]);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Fetch ALL from driver_applications collection
        const q = collection(db, "driver_applications");
        const unsub = onSnapshot(q, async (snapshot) => {
            const appsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Enrich each application with user data
            const enrichedApps = await Promise.all(appsData.map(async (app) => {
                try {
                    const userRef = doc(db, "users", app.uid || app.id);
                    const userSnap = await getDoc(userRef);
                    if (userSnap.exists()) {
                        const userData = userSnap.data();
                        return {
                            ...app,
                            // Use status from application, but allow driverStatus for consistency
                            status: app.driverStatus || app.status || "pending",
                            name: userData.name || userData.username || "Unknown",
                            email: userData.email || "N/A",
                            matricNumber: userData.matricNumber || "N/A"
                        };
                    }
                } catch (err) {
                    console.error("Error fetching user for app:", app.id, err);
                }
                return {
                    ...app,
                    status: app.driverStatus || app.status || "pending"
                };
            }));

            setApplications(enrichedApps);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    const handleAction = async (userId, approve) => {
        try {
            const statusLabel = approve ? 'approved' : 'rejected';

            // Calculate expiry date (30 days from now)
            const expiryDate = new Date();
            expiryDate.setDate(expiryDate.getDate() + 30);

            // 1. Update users collection
            const userRef = doc(db, "users", userId);
            await updateDoc(userRef, {
                driverStatus: statusLabel,
                "role.isDriver": approve,
                membershipStatus: approve ? "active" : "unactivate",
                driverExpiryDate: approve ? expiryDate : null,
                driverApprovedAt: approve ? new Date() : null // Capture approval timestamp
            });

            // 2. Update driver_applications collection
            const appRef = doc(db, "driver_applications", userId);
            await updateDoc(appRef, {
                driverStatus: statusLabel,
                status: statusLabel // Keep both for safety
            });

            // 3. Update students collection removed (data cleanup)

            alert(`Application ${statusLabel} successfully.`);
        } catch (error) {
            console.error("Error updating application:", error);
            alert("Failed to update application.");
        }
    };

    const filteredApps = applications.filter(app =>
        filter === "all" ? true : app.status === filter
    );

    if (loading) return <div>Loading applications...</div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1>Driver Applications</h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>Monitor and manage student driver credentials.</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', backgroundColor: 'var(--bg-card)', padding: '0.5rem', borderRadius: '0.75rem' }}>
                    {["all", "pending", "approved", "rejected"].map(s => (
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

            {filteredApps.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                    <Car size={48} color="var(--text-secondary)" style={{ marginBottom: '1rem', opacity: 0.5 }} />
                    <p>No {filter !== "all" ? filter : ""} applications found.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(450px, 1fr))', gap: '1.5rem' }}>
                    {filteredApps.map((app) => (
                        <div key={app.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', borderLeft: `4px solid ${app.status === 'approved' ? '#10b981' : app.status === 'pending' ? '#f59e0b' : '#ef4444'}` }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                                        <h3 style={{ fontSize: '1.25rem' }}>{app.name}</h3>
                                        <span style={{
                                            fontSize: '0.65rem', padding: '0.2rem 0.5rem', borderRadius: '1rem',
                                            backgroundColor: app.status === 'approved' ? 'rgba(16, 185, 129, 0.1)' : app.status === 'pending' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            color: app.status === 'approved' ? '#10b981' : app.status === 'pending' ? '#f59e0b' : '#ef4444',
                                            textTransform: 'uppercase', fontWeight: 'bold'
                                        }}>
                                            {app.status}
                                        </span>
                                    </div>
                                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{app.matricNumber}</div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.75rem' }}>
                                    {app.status !== 'approved' && (
                                        <button
                                            onClick={() => handleAction(app.id, true)}
                                            className="btn btn-primary"
                                            style={{ backgroundColor: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                            <Check size={18} /> Approve
                                        </button>
                                    )}
                                    {app.status !== 'rejected' && (
                                        <button
                                            onClick={() => handleAction(app.id, false)}
                                            className="btn"
                                            style={{ backgroundColor: '#ef4444', color: 'white', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                            <X size={18} /> Reject
                                        </button>
                                    )}
                                </div>

                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Mail size={16} /> {app.email}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Car size={16} /> {app.carModel} ({app.carPlate})
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <BadgeInfo size={16} /> Ownership: {app.ownership}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <FileText size={16} /> Applied: {app.submittedAt?.toDate ? format(app.submittedAt.toDate(), "dd MMM yyyy") : "N/A"}
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
                                <ImageThumbnail label="License" src={app.drivingLicensePhoto} />
                                <ImageThumbnail label="Road Tax" src={app.roadTax} />
                                <ImageThumbnail label="Car Photo" src={app.carPhoto} />
                                <ImageThumbnail label="Payment" src={app.membershippayment} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const ImageThumbnail = ({ label, src }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textAlign: 'center' }}>{label}</span>
        {src ? (
            <img
                src={src}
                alt={label}
                onClick={() => window.open(src, '_blank')}
                style={{ width: '100%', height: '60px', objectFit: 'cover', borderRadius: '4px', cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)' }}
            />
        ) : (
            <div style={{ width: '100%', height: '60px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem' }}>
                N/A
            </div>
        )}
    </div>
);

export default DriverApplication;
