import React, { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [userRole, setUserRole] = useState(null);
  const [scrollToFeatures, setScrollToFeatures] = useState(false);

  // ------------------ DATA ------------------
  const [appointments, setAppointments] = useState([
    { doctor: "Dr. Anita Sharma", patient: "Bharath", date: "2025-02-10", time: "10:00 AM" },
    { doctor: "Dr. Arjun Rao", patient: "Ravi", date: "2025-02-12", time: "3:00 PM" }
  ]);

  const [medicalRecords] = useState([
    { patient: "Bharath", title: "Blood Test", date: "2025-01-20", report: "Normal" },
    { patient: "Ravi", title: "X-Ray", date: "2025-01-12", report: "No Issues" }
  ]);

  const [consultations] = useState([
    { doctor: "Dr. Anita Sharma", patient: "Bharath", date: "2025-02-01", status: "Completed" }
  ]);

  const [prescriptions] = useState([
    { doctor: "Dr. Anita Sharma", patient: "Bharath", medicine: "Paracetamol", dosage: "500mg", date: "2025-02-05" }
  ]);

  // ------------------ NEW STATES (added) ------------------
  // Pharmacist-managed prescription list (initialized from prescriptions)
  const [pharmacyPrescriptions, setPharmacyPrescriptions] = useState(
    prescriptions.map((p, idx) => ({
      id: idx + 1,
      doctor: p.doctor,
      patient: p.patient,
      medicine: p.medicine,
      dosage: p.dosage,
      date: p.date,
      deliveryStatus: "Pending",
      paymentStatus: "Pending"
    }))
  );

  // Doctor prescription input fields
  const [docPatient, setDocPatient] = useState("");
  const [docMedicine, setDocMedicine] = useState("");
  const [docDosage, setDocDosage] = useState("");

  // Active consultations (ids)
  const [activeConsultations, setActiveConsultations] = useState([]);

  // Reminder timers storage so we can clear them when needed
  const [reminderTimers, setReminderTimers] = useState([]);
  // ------------------ ADD AFTER YOUR STATE DECLARATIONS ------------------

// Load from local storage when app initializes
useEffect(() => {
  const storedAppointments = localStorage.getItem("appointments");
  if (storedAppointments) setAppointments(JSON.parse(storedAppointments));

  const storedPharmacy = localStorage.getItem("pharmacyPrescriptions");
  if (storedPharmacy) setPharmacyPrescriptions(JSON.parse(storedPharmacy));

  const storedActiveConsult = localStorage.getItem("activeConsultations");
  if (storedActiveConsult) setActiveConsultations(JSON.parse(storedActiveConsult));
}, []);

// Save to local storage whenever these states change
useEffect(() => {
  localStorage.setItem("appointments", JSON.stringify(appointments));
}, [appointments]);

useEffect(() => {
  localStorage.setItem("pharmacyPrescriptions", JSON.stringify(pharmacyPrescriptions));
}, [pharmacyPrescriptions]);

useEffect(() => {
  localStorage.setItem("activeConsultations", JSON.stringify(activeConsultations));
}, [activeConsultations]);


  // ------------------ HELPERS (added) ------------------
  // Parse 'YYYY-MM-DD' and 'hh:mm AM/PM' into a Date object
  const parseDateTime = (dateStr, timeStr) => {
    // dateStr example: "2025-02-10"
    // timeStr example: "10:00 AM" or "3:00 PM"
    if (!dateStr || !timeStr) return null;
    const [year, month, day] = dateStr.split("-").map((n) => parseInt(n, 10));
    let [time, meridian] = timeStr.split(" ");
    let [hours, minutes] = time.split(":").map((n) => parseInt(n, 10));
    if ((meridian || "").toUpperCase() === "PM" && hours !== 12) hours += 12;
    if ((meridian || "").toUpperCase() === "AM" && hours === 12) hours = 0;
    // JS month is 0-indexed
    return new Date(year, month - 1, day, hours, minutes, 0, 0);
  };

  // Add a prescription (called by doctor)
  const addPrescription = (doctorName, patientName, medicine, dosage, dateStr) => {
    const newId = pharmacyPrescriptions.length ? pharmacyPrescriptions[pharmacyPrescriptions.length - 1].id + 1 : 1;
    const newPresc = {
      id: newId,
      doctor: doctorName,
      patient: patientName,
      medicine,
      dosage,
      date: dateStr || new Date().toISOString().split("T")[0],
      deliveryStatus: "Pending",
      paymentStatus: "Pending"
    };
    setPharmacyPrescriptions((prev) => [...prev, newPresc]);
    alert("Prescription added and sent to Pharmacist panel.");
    // clear fields
    setDocPatient("");
    setDocMedicine("");
    setDocDosage("");
  };

  // Toggle delivery / payment status (for pharmacist)
  const toggleDeliveryStatus = (id) => {
    setPharmacyPrescriptions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, deliveryStatus: p.deliveryStatus === "Pending" ? "Completed" : "Pending" } : p))
    );
  };
  const togglePaymentStatus = (id) => {
    setPharmacyPrescriptions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, paymentStatus: p.paymentStatus === "Pending" ? "Completed" : "Pending" } : p))
    );
  };

  // Start consultation (for both roles)
  const startConsultation = (role, appointment) => {
    // create a unique key for the consultation
    const key = `${appointment.doctor}_${appointment.patient}_${appointment.date}_${appointment.time}`;
    if (!activeConsultations.includes(key)) {
      setActiveConsultations((prev) => [...prev, key]);
    }
    alert(`${role === "doctor" ? "Doctor" : "Patient"} started consultation with ${appointment.patient || appointment.doctor}`);
    // For demonstration, we'll mark consultation started — no real video/rtc implemented
  };

  // Check if consultation is active
  const isConsultationActive = (appointment) => {
    const key = `${appointment.doctor}_${appointment.patient}_${appointment.date}_${appointment.time}`;
    return activeConsultations.includes(key);
  };

  // Clear existing timers
  const clearAllTimers = () => {
    reminderTimers.forEach((t) => clearTimeout(t));
    setReminderTimers([]);
  };

  // Set reminders (simple alert) for upcoming appointments relevant to the logged-in user
  useEffect(() => {
    // Only set reminders when somebody is logged in
    clearAllTimers();

    const timers = [];

    // choose relevant appointments:
    const relevantAppointments = appointments.filter((a) => {
      if (userRole === "patient") {
        // we don't have dynamic user identity; assume patient name "Bharath" as in your dataset
        return a.patient === "Bharath";
      }
      if (userRole === "doctor") {
        // assume this logged-in doctor is "Dr. Anita Sharma" for demo (first doctor)
        return a.doctor === "Dr. Anita Sharma";
      }
      // pharmacists do not receive appointment reminders
      return false;
    });

    relevantAppointments.forEach((a) => {
      const when = parseDateTime(a.date, a.time);
      if (!when) return;
      const now = new Date();
      const msUntil = when.getTime() - now.getTime();
      // If the appointment is in the future (within reasonable range)
      if (msUntil > 0 && msUntil <= 1000 * 60 * 60 * 24 * 30) { // only within 30 days to avoid extremely long timers
        const t = setTimeout(() => {
          alert(`Reminder: Consultation scheduled now with ${a.doctor} / patient ${a.patient} at ${a.time} on ${a.date}`);
        }, msUntil);
        timers.push(t);
      } else if (msUntil > 0 && msUntil <= 1000 * 60 * 60 * 24 * 365) {
        // if beyond 30 days but within a year, still schedule but with a safeguard (it's okay here)
        const t = setTimeout(() => {
          alert(`Reminder: Consultation scheduled now with ${a.doctor} / patient ${a.patient} at ${a.time} on ${a.date}`);
        }, msUntil);
        timers.push(t);
      }
    });

    setReminderTimers(timers);

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointments, userRole]);

  // ------------------ HOME ------------------
  const Home = () => {
    useEffect(() => {
      if (scrollToFeatures) {
        setTimeout(() => {
          const section = document.getElementById("features");
          if (section) section.scrollIntoView({ behavior: "smooth" });
          setScrollToFeatures(false);
        }, 150);
      }
    }, [scrollToFeatures]);

    return (
      <>
        <nav className="navbar">
          <div className="nav-container">
            <div className="logo">
              <h2>🩺 MediCare Virtual</h2>
            </div>

            <div className="nav-links">
              <a
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setCurrentPage("home");
                  setScrollToFeatures(true);
                }}
              >
                Features
              </a>
              <button className="login-btn" onClick={() => setCurrentPage("login")}>
                Sign In
              </button>
            </div>
          </div>
        </nav>

        <section className="hero">
          <div className="hero-container">
            <div className="hero-content">
              <h1>Virtual Healthcare at Your Fingertips</h1>
              <p>Book appointments, consult doctors, and access medical records.</p>

              <div className="hero-buttons">
                <button className="btn btn-primary" onClick={() => setCurrentPage("login")}>
                  Enter as Patient
                </button>
                <button className="btn btn-secondary" onClick={() => setCurrentPage("login")}>
                  Enter as Doctor
                </button>
                <button className="btn btn-secondary" onClick={() => setCurrentPage("login")}>
                  Enter as Pharmacist
                </button>
              </div>
            </div>

            <div className="medical-illustration">
              <div className="illustration-item doctor">👨‍⚕</div>
              <div className="illustration-item patient">👤</div>
              <div className="illustration-item pharmacy">💊</div>
            </div>
          </div>
        </section>

        <section id="features" className="features">
          <div className="container">
            <h2>Our Healthcare Services</h2>

            <div className="features-grid">
              <div className="feature-card">
                <div className="feature-icon">👨‍⚕</div>
                <h3>Patient Portal</h3>
                <p>Book appointments and access your medical information.</p>
              </div>

              <div className="feature-card">
                <div className="feature-icon">🩺</div>
                <h3>Doctor Dashboard</h3>
                <p>Consult patients, view their records, and manage prescriptions.</p>
              </div>

              <div className="feature-card">
                <div className="feature-icon">💊</div>
                <h3>Pharmacist Panel</h3>
                <p>Manage prescriptions and medication records.</p>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  };

  // ------------------ LOGIN ------------------
  const Login = () => {
    const [role, setRole] = useState("patient");

    const handleSubmit = (e) => {
      e.preventDefault();
      setUserRole(role);
      setCurrentPage("dashboard");
    };

    return (
      <div className="login-container">
        <div className="login-header">
          <h1>🩺 MediCare Virtual</h1>
          <p>Sign in to access your healthcare portal</p>
        </div>

        <div className="login-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input required />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input type="password" required />
            </div>

            {/* FORGOT PASSWORD ADDED */}
            <p className="forgot" onClick={() => alert("Password reset link sent!")}>
              Forgot Password?
            </p>

            <div className="role-switcher">
              <p>Sign in as:</p>
              <span onClick={() => setRole("patient")} className={role === "patient" ? "active role-option" : "role-option"}>Patient</span> |
              <span onClick={() => setRole("doctor")} className={role === "doctor" ? "active role-option" : "role-option"}>Doctor</span> |
              <span onClick={() => setRole("pharmacist")} className={role === "pharmacist" ? "active role-option" : "role-option"}>Pharmacist</span>
            </div>

            <button className="submit-btn">Sign In</button>
          </form>

          <button className="back-btn" onClick={() => setCurrentPage("home")}>
            ← Back to Home
          </button>
        </div>
      </div>
    );
  };

  // ------------------ PATIENT BOOKING PAGE ------------------
  const BookAppointment = () => {
    const [doctor, setDoctor] = useState("Dr. Anita Sharma");
    const [date, setDate] = useState("");
    const [time, setTime] = useState("");

    const today = new Date().toISOString().split("T")[0]; // disables past dates

    const submit = (e) => {
      e.preventDefault();

      if (!date || !time) {
        alert("Please select date and time.");
        return;
      }

      const selectedDate = new Date(date);
      const now = new Date();

      if (selectedDate < now.setHours(0,0,0,0)) {
        alert("Cannot book appointments on past dates.");
        return;
      }

      setAppointments([
        ...appointments,
        { doctor, patient: "Bharath", date, time }
      ]);

      alert("Appointment Booked Successfully!");
      setCurrentPage("appointments");
    };

    return (
      <Page title="Book an Appointment">
        <form className="booking-form" onSubmit={submit}>
          <label>Choose Doctor</label>
          <select value={doctor} onChange={(e) => setDoctor(e.target.value)}>
            <option>Dr. Anita Sharma</option>
            <option>Dr. Arjun Rao</option>
          </select>

          <label>Select Date</label>
          <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />

          <label>Select Time</label>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />

          <button className="submit-btn" style={{ marginTop: "15px" }}>Book Appointment</button>
        </form>
      </Page>
    );
  };

  // ------------------ PATIENT PAGES ------------------
  const PatientAppointments = () => (
    <Page title="Your Appointments">
      <button className="card-action-btn" onClick={() => setCurrentPage("bookAppointment")} style={{ marginBottom: "20px" }}>
        + Book New Appointment
      </button>

      {appointments
        .filter((a) => a.patient === "Bharath")
        .map((a, i) => (
          <div key={i} className="appointment-row">
            <Card title={`${a.doctor}`} text={`Date: ${a.date} | Time: ${a.time}`} />
            <div className="appointment-actions">
              <button
                className="start-consult-btn"
                onClick={() => {
                  startConsultation("patient", a);
                }}
              >
                Start Consultation
              </button>
              {isConsultationActive(a) && <span className="active-badge">In Session</span>}
            </div>
          </div>
        ))}
    </Page>
  );

  const PatientMedicalRecords = () => (
    <Page title="Medical Records">
      {medicalRecords
        .filter((r) => r.patient === "Bharath")
        .map((r, i) => (
          <Card key={i} title={`${r.title}`} text={`Date: ${r.date} | Report: ${r.report}`} />
        ))}
    </Page>
  );

  const PatientConsultations = () => (
    <Page title="Consultations">
      {consultations
        .filter((c) => c.patient === "Bharath")
        .map((c, i) => (
          <Card key={i} title={`Doctor: ${c.doctor}`} text={`Date: ${c.date} | Status: ${c.status}`} />
        ))}
    </Page>
  );

  const PatientPrescriptions = () => (
    <Page title="Prescription History">
      {pharmacyPrescriptions
        .filter((p) => p.patient === "Bharath")
        .map((p, i) => (
          <Card key={i} title={`${p.medicine} (${p.dosage})`} text={`Date: ${p.date} | Doctor: ${p.doctor}`} />
        ))}
    </Page>
  );

  // ------------------ DOCTOR PAGES ------------------
  const DoctorAppointments = () => (
    <Page title="Doctor – All Appointments">
      {appointments
        .filter((a) => a.doctor === "Dr. Anita Sharma")
        .map((a, i) => (
          <div key={i} className="appointment-row">
            <Card
              title={`Patient: ${a.patient}`}
              text={`Doctor: ${a.doctor} | Date: ${a.date} | Time: ${a.time}`}
            />
            <div className="appointment-actions">
              <button
                className="start-consult-btn"
                onClick={() => {
                  startConsultation("doctor", a);
                }}
              >
                Start Consultation
              </button>
              {isConsultationActive(a) && <span className="active-badge">In Session</span>}
            </div>
          </div>
        ))}
    </Page>
  );

  const DoctorPatientRecords = () => (
    <Page title="Patient Medical Records">
      {medicalRecords.map((r, i) => (
        <Card key={i} title={`${r.patient} – ${r.title}`} text={`Date: ${r.date} | Report: ${r.report}`} />
      ))}
    </Page>
  );

  const DoctorConsultations = () => (
    <Page title="Consult Patients">
      {consultations.map((c, i) => (
        <Card key={i} title={`Patient: ${c.patient}`} text={`Date: ${c.date} | Status: ${c.status}`} />
      ))}
    </Page>
  );

  const DoctorPrescriptions = () => (
    <Page title="Manage Prescriptions">
      <div className="prescription-form">
        <label>Patient</label>
        <select value={docPatient} onChange={(e) => setDocPatient(e.target.value)}>
          <option value="">Select patient</option>
          {/* populate from appointments */}
          {Array.from(new Set(appointments.map((a) => a.patient))).map((p, idx) => (
            <option key={idx} value={p}>
              {p}
            </option>
          ))}
        </select>

        <label>Medicine</label>
        <input value={docMedicine} onChange={(e) => setDocMedicine(e.target.value)} placeholder="e.g., Paracetamol" />

        <label>Dosage</label>
        <input value={docDosage} onChange={(e) => setDocDosage(e.target.value)} placeholder="e.g., 500mg" />

        <button
          className="submit-btn"
          onClick={() => {
            if (!docPatient || !docMedicine || !docDosage) {
              alert("Please fill patient, medicine and dosage.");
              return;
            }
            addPrescription("Dr. Anita Sharma", docPatient, docMedicine, docDosage);
          }}
          style={{ marginTop: "12px" }}
        >
          Add Prescription (Send to Pharmacist)
        </button>
      </div>

      <div style={{ marginTop: 20 }}>
        <h3>Existing Prescriptions (all)</h3>
        {pharmacyPrescriptions.map((p) => (
          <div className="prescription-row" key={p.id}>
            <div>
              <strong>{p.medicine} ({p.dosage})</strong>
              <div className="muted">Patient: {p.patient} • Doctor: {p.doctor} • Date: {p.date}</div>
            </div>
            <div>
              <span className={`status-badge ${p.deliveryStatus === "Completed" ? "completed" : "pending"}`}>
                {p.deliveryStatus}
              </span>
              <span className={`status-badge ${p.paymentStatus === "Completed" ? "completed" : "pending"}`}>
                {p.paymentStatus}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Page>
  );

  // ------------------ PHARMACIST PANEL (added) ------------------
  const PharmacistPanel = () => (
    <Page title="Pharmacist – Prescriptions">
      <div className="pharmacy-list">
        {pharmacyPrescriptions.length === 0 && <p>No prescriptions yet.</p>}
        {pharmacyPrescriptions.map((p) => (
          <div key={p.id} className="pharmacy-card">
            <div>
              <h3>{p.medicine} ({p.dosage})</h3>
              <p className="muted">Patient: {p.patient} • Doctor: {p.doctor} • Date: {p.date}</p>
            </div>

            <div className="pharmacy-actions">
              <div>
                <div className={`status-badge ${p.deliveryStatus === "Completed" ? "completed" : "pending"}`}>
                  {p.deliveryStatus}
                </div>
                <button className="small-btn" onClick={() => toggleDeliveryStatus(p.id)}>
                  Toggle Delivery
                </button>
              </div>

              <div>
                <div className={`status-badge ${p.paymentStatus === "Completed" ? "completed" : "pending"}`}>
                  {p.paymentStatus}
                </div>
                <button className="small-btn" onClick={() => togglePaymentStatus(p.id)}>
                  Toggle Payment
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Page>
  );

  // ------------------ REUSABLE COMPONENTS ------------------
  const Page = ({ title, children }) => (
    <div className="dashboard-container">
      <div className="dashboard-content">
        <h1 style={{ color: "#ff9f45" }}>{title}</h1>
        {children}
        <button className="back-btn" onClick={() => setCurrentPage("dashboard")}>
          ← Back
        </button>
      </div>
    </div>
  );

  const Card = ({ title, text }) => (
    <div className="dashboard-card">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );

  // ------------------ DASHBOARD ------------------
  const Dashboard = () => {
    return (
      <div className="dashboard-container">
        <nav className="dashboard-nav">
          <div className="nav-brand"><h2>🩺 MediCare Virtual</h2></div>

          <div className="nav-actions">
            <span className="user-role">Logged in as: {userRole}</span>
            <button className="logout-btn" onClick={() => setCurrentPage("home")}>Logout</button>
          </div>
        </nav>

        <div className="dashboard-content">
          <header className="dashboard-header">
            <h1>
              {userRole === "doctor" ? "Doctor Dashboard"
                : userRole === "pharmacist" ? "Pharmacist Portal"
                : "Patient Portal"}
            </h1>
            <p>Welcome to your healthcare portal</p>
          </header>

          <div className="dashboard-grid">

            {userRole === "doctor" && (
              <>
                <DashboardCard n="1" label="View Appointments" page="doctorAppointments" />
                <DashboardCard n="2" label="Patient Medical Records" page="doctorPatientRecords" />
                <DashboardCard n="3" label="Consult Patients" page="doctorConsultations" />
                <DashboardCard n="4" label="Manage Prescriptions" page="doctorPrescriptions" />
              </>
            )}

            {userRole === "patient" && (
              <>
                <DashboardCard n="1" label="Book Appointments" page="appointments" />
                <DashboardCard n="2" label="Access Medical Records" page="medicalRecords" />
                <DashboardCard n="3" label="Virtual Consultations" page="consultations" />
                <DashboardCard n="4" label="Prescription History" page="prescriptions" />
              </>
            )}

            {/* Pharmacist dashboard card(s) */}
            {userRole === "pharmacist" && (
              <>
                <DashboardCard n="1" label="View Prescriptions" page="pharmacistPanel" />
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const DashboardCard = ({ n, label, page }) => (
    <div className="dashboard-card">
      <div className="card-icon">{n}</div>
      <h3>{label}</h3>
      <button className="card-action-btn" onClick={() => setCurrentPage(page)}>Access</button>
    </div>
  );

  // ------------------ PAGE ROUTING ------------------
  const renderPage = () => {
    switch (currentPage) {
      case "login": return <Login />;
      case "dashboard": return <Dashboard />;

      // PATIENT
      case "appointments": return <PatientAppointments />;
      case "bookAppointment": return <BookAppointment />;
      case "medicalRecords": return <PatientMedicalRecords />;
      case "consultations": return <PatientConsultations />;
      case "prescriptions": return <PatientPrescriptions />;

      // DOCTOR
      case "doctorAppointments": return <DoctorAppointments />;
      case "doctorPatientRecords": return <DoctorPatientRecords />;
      case "doctorConsultations": return <DoctorConsultations />;
      case "doctorPrescriptions": return <DoctorPrescriptions />;

      // PHARMACIST
      case "pharmacistPanel": return <PharmacistPanel />;
      default: return <Home />;
    }
  };

  return <div className="App">{renderPage()}</div>;
}

export default App;