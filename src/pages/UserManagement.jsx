import { useState, useEffect } from "react";
import { collection, onSnapshot, doc, getDoc, updateDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import {
    UserCheck,
    UserX,
    Eye,
    X,
    Car,
    FileText,
    CreditCard,
    Calendar,
    Shield,
    Award,
    Ban
} from "lucide-react";
import { format } from "date-fns";

const convertImageUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    if (url.startsWith('gs://')) {
        try {
            const bucketAndPath = url.replace('gs://', '');
            const parts = bucketAndPath.split('/');
            if (parts.length < 2) return null;
            const bucket = parts[0];
            const path = parts.slice(1).join('/');
            const encodedPath = encodeURIComponent(path);
            return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodedPath}?alt=media`;
        } catch (e) {
            console.error("Error converting image URL:", e);
            return url;
        }
    }
    return url;
};

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState(null);
    const [driverDetails, setDriverDetails] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");

    // Block Modal State
    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
    const [userToBlock, setUserToBlock] = useState(null);
    const [blockReason, setBlockReason] = useState("");

    useEffect(() => {
        const unsub = onSnapshot(collection(db, "users"), (snapshot) => {
            const userList = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setUsers(userList);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    // Real-time listener for selected user details
    useEffect(() => {
        if (!isModalOpen || !selectedUser?.id) return;

        const unsub = onSnapshot(doc(db, "users", selectedUser.id), (snapshot) => {
            if (snapshot.exists()) {
                setSelectedUser({
                    id: snapshot.id,
                    ...snapshot.data()
                });
            }
        });

        return () => unsub();
    }, [isModalOpen, selectedUser?.id]);

    const filteredUsers = users.filter(user => {
        // Search Filter
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch =
            (user.name?.toLowerCase() || "").includes(searchLower) ||
            (user.email?.toLowerCase() || "").includes(searchLower) ||
            (user.matricNumber?.toLowerCase() || "").includes(searchLower);

        // Role Filter
        let matchesRole = true;
        if (roleFilter === "driver") matchesRole = user.role?.isDriver === true;
        if (roleFilter === "passenger") matchesRole = !user.role?.isDriver;

        // Status Filter
        let matchesStatus = true;
        if (statusFilter === "blocked") matchesStatus = user.status === "blocked";
        if (statusFilter === "active") matchesStatus = user.status !== "blocked";

        return matchesSearch && matchesRole && matchesStatus;
    });

    const fetchDetailView = async (user) => {
        setSelectedUser(user);
        setDriverDetails(null);
        setIsModalOpen(true);

        if (user.driverStatus === 'approved' || user.role?.isDriver) {
            try {
                const appRef = doc(db, "driver_applications", user.id || user.userId);
                const appSnap = await getDoc(appRef);
                if (appSnap.exists()) {
                    setDriverDetails(appSnap.data());
                }
            } catch (error) {
                console.error("Error fetching driver details:", error);
            }
        }
    };

    const toggleDriverStatus = async (userId, currentStatus) => {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, {
            "role.isDriver": !currentStatus,
            driverStatus: !currentStatus ? 'approved' : 'none',
            membershipStatus: !currentStatus ? 'active' : 'unactivate'
        });
    };

    // Block Logic
    const openBlockModal = (user) => {
        setUserToBlock(user);
        setBlockReason("");
        setIsBlockModalOpen(true);
    };

    const confirmBlock = async () => {
        if (!userToBlock || !blockReason.trim()) {
            alert("Please provide a reason for blocking this user.");
            return;
        }

        try {
            const adminName = localStorage.getItem("adminName") || "Admin"; // Get logged-in admin

            // 1. Create entry in blocklist
            await setDoc(doc(db, "blocklist", userToBlock.id), {
                status: "blocked",
                reason: blockReason,
                timestamp: serverTimestamp(),
                blockedBy: adminName,
                studentId: userToBlock.id,
                studentName: userToBlock.name || "Unknown"
            });

            // 2. Update user status in users collection
            await updateDoc(doc(db, "users", userToBlock.id), {
                status: "blocked"
            });

            setIsBlockModalOpen(false);
            setUserToBlock(null);
            alert("User has been blocked successfully.");
        } catch (error) {
            console.error("Error blocking user:", error);
            alert("Failed to block user.");
        }
    };

    if (loading) return <div>Loading users...</div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1>User Management</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Manage all registered users.</p>
                </div>
                <div className="card" style={{ padding: '0.5rem 1rem' }}>
                    Total Users: {filteredUsers.length} / {users.length}
                </div>
            </div>

            {/* Filters Bar */}
            <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <input
                    type="text"
                    placeholder="Search by Name, Email, Matric No..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-main)',
                        color: 'var(--text-primary)',
                        flexGrow: 1,
                        minWidth: '200px'
                    }}
                />

                <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-main)',
                        color: 'var(--text-primary)'
                    }}
                >
                    <option value="all">All Roles</option>
                    <option value="driver">Drivers</option>
                    <option value="passenger">Passengers</option>
                </select>

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-main)',
                        color: 'var(--text-primary)'
                    }}
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="blocked">Blocked</option>
                </select>
            </div>

            <div className="card" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                            <th style={{ padding: '1rem' }}>Name</th>
                            <th style={{ padding: '1rem' }}>Matric No</th>
                            <th style={{ padding: '1rem' }}>Joined Date</th>
                            <th style={{ padding: '1rem' }}>Status</th>
                            <th style={{ padding: '1rem' }}>Driver</th>
                            <th style={{ padding: '1rem' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map((user) => {
                            const isBlocked = user.status === "blocked";
                            return (
                                <tr key={user.id} style={{ borderBottom: '1px solid var(--border-color)', opacity: isBlocked ? 0.6 : 1 }}>
                                    <td style={{ padding: '1rem' }}>{user.name || "N/A"}</td>
                                    <td style={{ padding: '1rem' }}>{user.matricNumber || user.userId || "N/A"}</td>
                                    <td style={{ padding: '1rem' }}>
                                        {user.createdAt?.toDate ? format(user.createdAt.toDate(), "dd MMM yyyy") : "N/A"}
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        {isBlocked ? (
                                            <span style={{ color: '#ef4444', fontWeight: 'bold' }}>BLOCKED</span>
                                        ) : (
                                            <span style={{ color: '#10b981' }}>Active</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        {user.role?.isDriver ? "Yes" : "No"}
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <button
                                                onClick={() => fetchDetailView(user)}
                                                className="btn"
                                                style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '0.4rem' }}
                                                title="View More"
                                            >
                                                <Eye size={18} />
                                            </button>

                                            {!isBlocked && (
                                                <button
                                                    onClick={() => openBlockModal(user)}
                                                    className="btn"
                                                    style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '0.4rem' }}
                                                    title="Block User"
                                                >
                                                    <Ban size={18} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Block User Modal */}
            {isBlockModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                    backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center',
                    alignItems: 'center', zIndex: 1010
                }}>
                    <div className="card" style={{ width: '400px', backgroundColor: '#1e293b', border: '1px solid #334155', padding: '2rem' }}>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Ban size={24} /> Block User
                        </h2>
                        <p style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
                            Are you sure you want to block <strong>{userToBlock?.name}</strong>? They will be logged out and unable to access the app.
                        </p>

                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Reason for blocking <span style={{ color: '#ef4444' }}>*</span></label>
                            <textarea
                                value={blockReason}
                                onChange={(e) => setBlockReason(e.target.value)}
                                style={{
                                    width: '100%',
                                    height: '100px',
                                    backgroundColor: '#0f172a',
                                    border: '1px solid #334155',
                                    color: 'white',
                                    padding: '0.75rem',
                                    borderRadius: '0.5rem',
                                    resize: 'none'
                                }}
                                placeholder="e.g. Violation of Terms of Service..."
                            ></textarea>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button
                                onClick={() => setIsBlockModalOpen(false)}
                                className="btn"
                                style={{ backgroundColor: 'transparent', color: 'var(--text-secondary)' }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmBlock}
                                className="btn"
                                style={{ backgroundColor: '#ef4444', color: 'white' }}
                            >
                                Block User
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* User Detail Modal */}
            {isModalOpen && selectedUser && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                    backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center',
                    alignItems: 'center', zIndex: 1000, padding: '2rem'
                }}>
                    <div className="card" style={{
                        width: '100%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto',
                        position: 'relative', border: '1px solid var(--border-color)',
                        backgroundColor: '#1e293b'
                    }}>
                        <button
                            onClick={() => setIsModalOpen(false)}
                            style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}
                        >
                            <X size={24} />
                        </button>

                        <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem' }}>
                            <div style={{ width: '100px', height: '100px', borderRadius: '50%', backgroundColor: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '3px solid #3b82f6' }}>
                                {selectedUser.profilePicture ? (
                                    <img
                                        src={convertImageUrl(selectedUser.profilePicture)}
                                        alt={selectedUser.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                                        onClick={() => window.open(convertImageUrl(selectedUser.profilePicture), '_blank')}
                                    />
                                ) : (
                                    <span style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'white' }}>{selectedUser.name?.charAt(0)}</span>
                                )}
                            </div>
                            <div style={{ flexGrow: 1 }}>
                                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{selectedUser.name}</h2>
                                <p style={{ color: 'var(--text-secondary)' }}>{selectedUser.email}</p>
                                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                    <div style={{ padding: '0.25rem 0.75rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '1rem', fontSize: '0.75rem' }}>
                                        {selectedUser.role?.isPassenger ? "Active Passenger" : "Guest"}
                                    </div>
                                    {selectedUser.role?.isDriver && (
                                        <div style={{ padding: '0.25rem 0.75rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderRadius: '1rem', fontSize: '0.75rem' }}>
                                            Active Driver
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                            <div>
                                <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Shield size={18} color="#3b82f6" /> Academic Info
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <DetailItem label="Matric Number" value={selectedUser.matricNumber || selectedUser.userId} />
                                    <DetailItem label="Phone" value={selectedUser.phone} />
                                    <DetailItem label="Gender" value={selectedUser.gender} />
                                    <DetailItem label="School" value={selectedUser.school} />
                                    <DetailItem label="Joined Date" value={selectedUser.createdAt?.toDate ? format(selectedUser.createdAt.toDate(), "PPP") : "N/A"} />
                                </div>
                            </div>

                            <div>
                                <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Award size={18} color="#f59e0b" /> Application Stats
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <DetailItem label="Current Points" value={`${selectedUser.points || 0} pts`} />
                                    <DetailItem label="Wallet Balance" value={`RM ${Number(selectedUser.walletBalance || 0).toFixed(2)}`} />
                                    {Number(selectedUser.rating || 0) > 0 && (
                                        <DetailItem label="Rating" value={`${Number(selectedUser.rating).toFixed(1)} / 5.0`} />
                                    )}
                                    <DetailItem label="Membership" value={selectedUser.membershipStatus} />
                                    <DetailItem label="Driver Status" value={selectedUser.driverStatus} />
                                </div>
                            </div>
                        </div>

                        {driverDetails && (
                            <div style={{ marginTop: '3rem', borderTop: '1px solid var(--border-color)', paddingTop: '2rem' }}>
                                <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <Car size={24} color="#10b981" /> Driver & Vehicle Details
                                </h3>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
                                    <DetailItem label="Vehicle Model" value={driverDetails.carModel} />
                                    <DetailItem label="Car Plate" value={driverDetails.carPlate} />
                                    <DetailItem label="Car Ownership" value={driverDetails.ownership} />
                                    <DetailItem label="Submitted At" value={driverDetails.submittedAt?.toDate ? format(driverDetails.submittedAt.toDate(), "PPP") : "N/A"} />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
                                    <ImageDetail label="Driving License" src={driverDetails.drivingLicensePhoto} />
                                    <ImageDetail label="Road Tax" src={driverDetails.roadTax} />
                                    <ImageDetail label="Car Photo" src={driverDetails.carPhoto} />
                                    <ImageDetail label="Membership Payment" src={driverDetails.membershippayment} />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const DetailItem = ({ label, value }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{label}</span>
        <span style={{ fontWeight: '500' }}>{value || "N/A"}</span>
    </div>
);

const ImageDetail = ({ label, src }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
        {src ? (
            <img
                src={src}
                alt={label}
                style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '0.5rem', border: '1px solid var(--border-color)', cursor: 'pointer' }}
                onClick={() => window.open(src, '_blank')}
            />
        ) : (
            <div style={{ width: '100%', height: '120px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                No Image
            </div>
        )}
    </div>
);

export default UserManagement;
