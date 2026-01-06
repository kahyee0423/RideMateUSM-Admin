import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { Car, Lock, Mail, ArrowRight } from "lucide-react";

const Login = () => {
    const [email, setEmail] = useState("admin@usm.my");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const adminRef = collection(db, "admin");
            const q = query(adminRef, where("email", "==", email));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                setError("Invalid email or password");
                setLoading(false);
                return;
            }

            const adminData = querySnapshot.docs[0].data();

            if (adminData.password === password) {
                localStorage.setItem("isAdmin", "true");
                localStorage.setItem("adminName", adminData.username || "Admin");
                localStorage.setItem("adminId", querySnapshot.docs[0].id);
                navigate("/");
            } else {
                setError("Invalid email or password");
            }
        } catch (err) {
            console.error("Login error:", err);
            setError("Failed to login. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            height: "100vh",
            width: "100vw",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(-45deg, #0f172a, #1e293b, #0f172a, #334155)",
            backgroundSize: "400% 400%",
            animation: "gradient 15s ease infinite",
            position: "relative",
            overflow: "hidden"
        }}>
            <style>
                {`
                @keyframes gradient {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
                 input::placeholder {
                    color: #94a3b8;
                    opacity: 1;
                }
                .input-group:focus-within svg {
                    color: #3b82f6 !important;
                }
                .input-group:focus-within input {
                    border-color: #3b82f6 !important;
                    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
                }
                `}
            </style>

            {/* Decorative circles */}
            <div style={{
                position: "absolute",
                top: "10%",
                left: "20%",
                width: "300px",
                height: "300px",
                background: "radial-gradient(circle, rgba(59,130,246,0.15) 0%, rgba(0,0,0,0) 70%)",
                borderRadius: "50%",
                pointerEvents: "none"
            }} />
            <div style={{
                position: "absolute",
                bottom: "10%",
                right: "20%",
                width: "400px",
                height: "400px",
                background: "radial-gradient(circle, rgba(16,185,129,0.1) 0%, rgba(0,0,0,0) 70%)",
                borderRadius: "50%",
                pointerEvents: "none"
            }} />

            <div className="card" style={{
                width: "100%",
                maxWidth: "440px",
                padding: "3rem",
                backgroundColor: "rgba(30, 41, 59, 0.7)",
                backdropFilter: "blur(20px)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "1.5rem",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                display: "flex",
                flexDirection: "column",
                gap: "2rem",
                zIndex: 10
            }}>
                <div style={{ textAlign: "center" }}>
                    <div style={{
                        display: "inline-flex",
                        padding: "1.25rem",
                        borderRadius: "1.25rem",
                        background: "linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(59, 130, 246, 0.05))",
                        marginBottom: "1.5rem",
                        border: "1px solid rgba(59, 130, 246, 0.2)"
                    }}>
                        <Car size={40} color="#3b82f6" strokeWidth={1.5} />
                    </div>
                    <h1 style={{
                        fontSize: "2rem",
                        fontWeight: "800",
                        marginBottom: "0.5rem",
                        letterSpacing: "-0.025em",
                        background: "linear-gradient(to right, #ffffff, #94a3b8)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent"
                    }}>
                        RideMate USM
                    </h1>
                    <p style={{
                        color: "#94a3b8",
                        fontSize: "1rem",
                        fontWeight: "500"
                    }}>
                        Admin Authentication
                    </p>
                </div>

                <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                    <div>
                        <label style={{ display: "block", marginBottom: "0.75rem", fontSize: "0.9rem", color: "#e2e8f0", fontWeight: "500" }}>
                            Email Address
                        </label>
                        <div className="input-group" style={{ position: "relative" }}>
                            <Mail size={20} style={{ position: "absolute", left: "16px", top: "16px", color: "#64748b", transition: "color 0.2s" }} />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: "1rem 1rem 1rem 3rem", // Left padding for icon
                                    backgroundColor: "rgba(15, 23, 42, 0.6)",
                                    border: "1px solid #334155",
                                    borderRadius: "0.75rem",
                                    color: "white",
                                    fontSize: "1rem",
                                    transition: "all 0.2s ease",
                                    outline: "none"
                                }}
                                placeholder="hello@example.com"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label style={{ display: "block", marginBottom: "0.75rem", fontSize: "0.9rem", color: "#e2e8f0", fontWeight: "500" }}>
                            Password
                        </label>
                        <div className="input-group" style={{ position: "relative" }}>
                            <Lock size={20} style={{ position: "absolute", left: "16px", top: "16px", color: "#64748b", transition: "color 0.2s" }} />
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: "1rem 1rem 1rem 3rem",
                                    backgroundColor: "rgba(15, 23, 42, 0.6)",
                                    border: "1px solid #334155",
                                    borderRadius: "0.75rem",
                                    color: "white",
                                    fontSize: "1rem",
                                    transition: "all 0.2s ease",
                                    outline: "none"
                                }}
                                placeholder="Enter your password"
                                required
                            />
                        </div>
                    </div>

                    {error && (
                        <div style={{
                            padding: "1rem",
                            backgroundColor: "rgba(239, 68, 68, 0.1)",
                            color: "#f87171",
                            borderRadius: "0.75rem",
                            fontSize: "0.9rem",
                            textAlign: "center",
                            border: "1px solid rgba(239, 68, 68, 0.2)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "0.5rem"
                        }}>
                            <span>⚠️</span> {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: "100%",
                            padding: "1rem",
                            marginTop: "0.5rem",
                            backgroundColor: "#3b82f6",
                            backgroundImage: "linear-gradient(to right, #3b82f6, #2563eb)",
                            color: "white",
                            border: "none",
                            borderRadius: "0.75rem",
                            fontSize: "1rem",
                            fontWeight: "600",
                            cursor: loading ? "not-allowed" : "pointer",
                            transition: "all 0.2s ease",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "0.5rem",
                            boxShadow: "0 4px 6px -1px rgba(59, 130, 246, 0.3), 0 2px 4px -1px rgba(59, 130, 246, 0.1)"
                        }}
                        onMouseOver={(e) => !loading && (e.currentTarget.style.transform = "translateY(-1px)")}
                        onMouseOut={(e) => !loading && (e.currentTarget.style.transform = "translateY(0)")}
                    >
                        {loading ? "Signing in..." : <>Sign In <ArrowRight size={18} /></>}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;
