'use strict';

/* ═══════════════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════════════ */
const state = {
  role:             'patient',
  doctors:          [],
  appointments:     [],
  selectedDoctor:   null,
  selectedSlot:     null,
  currentDoctorId:  'D001',    // active in doctor dashboard
};

/* ═══════════════════════════════════════════════════════
   API LAYER
═══════════════════════════════════════════════════════ */
const api = {
  async request(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch('/api' + path, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },
  get:    (path)        => api.request('GET',    path),
  post:   (path, body)  => api.request('POST',   path, body),
  put:    (path, body)  => api.request('PUT',    path, body),
  remove: (path)        => api.request('DELETE', path),
};

/* ═══════════════════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════════════════ */
const $ = (id) => document.getElementById(id);
const $q = (sel, ctx = document) => ctx.querySelector(sel);

/** Format YYYY-MM-DD → "Mon, Jun 19 2026" */
function fmtDate(str) {
  if (!str) return '—';
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

/** Generate star HTML for a rating (0-5) */
function stars(rating) {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

/** Today as YYYY-MM-DD string */
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

/** Return a status badge HTML string */
function statusBadge(status) {
  const map = { pending: '⏳ Pending', approved: '✅ Approved', cancelled: '❌ Cancelled', completed: '✔ Completed' };
  return `<span class="status-badge status-${status}">${map[status] || status}</span>`;
}

/* ═══════════════════════════════════════════════════════
   TOAST NOTIFICATIONS
═══════════════════════════════════════════════════════ */
function toast(title, msg = '', type = 'info', duration = 4000) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const container = $('toastContainer');

  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      ${msg ? `<div class="toast-msg">${msg}</div>` : ''}
    </div>`;

  container.appendChild(el);

  setTimeout(() => {
    el.classList.add('removing');
    setTimeout(() => el.remove(), 320);
  }, duration);
}

/* ═══════════════════════════════════════════════════════
   DATA LOADING
═══════════════════════════════════════════════════════ */
async function loadDoctors() {
  try {
    state.doctors = await api.get('/doctors');
  } catch (e) {
    toast('Load Error', 'Could not fetch doctors list.', 'error');
    state.doctors = [];
  }
}

async function loadAppointments() {
  try {
    state.appointments = await api.get('/appointments');
  } catch (e) {
    toast('Load Error', 'Could not fetch appointments.', 'error');
    state.appointments = [];
  }
}

/* ═══════════════════════════════════════════════════════
   NAVIGATION & ROLE SWITCHING
═══════════════════════════════════════════════════════ */
function setupNavigation() {
  // Role buttons
  document.querySelectorAll('.role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const role = btn.dataset.role;
      switchRole(role);

      // Close mobile menu
      const navRoles = $q('.nav-roles');
      if (navRoles) navRoles.classList.remove('open');
    });
  });

  // Mobile menu toggle
  const menuToggle = $('menuToggle');
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      $q('.nav-roles').classList.toggle('open');
    });
  }

  // Close mobile menu when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-roles') && !e.target.closest('#menuToggle')) {
      const nr = $q('.nav-roles');
      if (nr) nr.classList.remove('open');
    }
  });
}

function switchRole(role) {
  state.role = role;

  // Update button states
  document.querySelectorAll('.role-btn').forEach(btn => {
    const isActive = btn.dataset.role === role;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive);
  });

  // Show/hide views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = $(`${role}-view`);
  if (target) target.classList.add('active');

  // Render the appropriate view
  if (role === 'patient')    renderPatientView();
  else if (role === 'doctor') renderDoctorView();
  else if (role === 'admin')  renderAdminView();
}

/* ═══════════════════════════════════════════════════════
   PATIENT VIEW
═══════════════════════════════════════════════════════ */
function renderPatientView() {
  renderDoctorsGrid(state.doctors);
  renderPatientAppointments();
  updateHeroStats();
}

function updateHeroStats() {
  const el = $('stat-doctors');
  const apptEl = $('stat-appointments');
  if (el) el.textContent = state.doctors.length;
  if (apptEl) {
    const today = todayStr();
    const todayCount = state.appointments.filter(a => a.date === today && a.status !== 'cancelled').length;
    apptEl.textContent = todayCount;
  }
}

function renderDoctorsGrid(doctors) {
  const grid = $('doctorsGrid');
  if (!grid) return;

  const count = $('resultsCount');
  if (count) count.textContent = `Showing ${doctors.length} doctor${doctors.length !== 1 ? 's' : ''}`;

  if (!doctors.length) {
    grid.innerHTML = `<div class="empty-state">
      <div class="empty-icon">🔍</div>
      <h4>No Doctors Found</h4>
      <p>Try adjusting your filters or search term.</p>
    </div>`;
    return;
  }

  grid.innerHTML = doctors.map(doc => buildDoctorCard(doc)).join('');

  // Attach book buttons
  grid.querySelectorAll('.book-btn').forEach(btn => {
    btn.addEventListener('click', () => openBookingModal(btn.dataset.id));
  });
}

function buildDoctorCard(doc) {
  const ratingStars = stars(doc.rating);
  const dayAbbr = (d) => d.slice(0, 3);

  return `
  <div class="doctor-card" role="listitem">
    <div class="doctor-card-top">
      <div class="doctor-avatar" style="background:${doc.color};">${doc.initials}</div>
      <div class="doctor-top-info">
        <h3>${doc.name}</h3>
        <span class="spec-badge">${doc.specialization}</span>
        <div class="doctor-rating">
          <span class="rating-stars">${ratingStars}</span>
          <span class="rating-num">${doc.rating}</span>
          <span class="rating-reviews">(${doc.reviews})</span>
        </div>
      </div>
    </div>
    <div class="doctor-card-body">
      <p class="doctor-bio">${doc.bio}</p>
      <div class="doctor-meta">
        <span class="meta-item"><span class="meta-icon">🎓</span>${doc.qualification}</span>
        <span class="meta-item"><span class="meta-icon">⏱️</span>${doc.experience}</span>
      </div>
      <div class="available-days-row">
        ${doc.availableDays.map(d => `<span class="day-pill">${dayAbbr(d)}</span>`).join('')}
      </div>
    </div>
    <div class="doctor-card-footer">
      <div class="fee-info">
        <span class="fee-label">Consultation Fee</span>
        <span class="fee-amount">$${doc.fee}</span>
      </div>
      <button class="book-btn" data-id="${doc.id}" aria-label="Book appointment with ${doc.name}">
        📅 Book
      </button>
    </div>
  </div>`;
}

function renderPatientAppointments() {
  const container = $('patientAppointments');
  if (!container) return;

  // Show appointments for "John Doe" (mock logged-in patient)
  const mine = state.appointments.filter(a =>
    a.patientName.toLowerCase().includes('john doe')
  ).sort((a, b) => (a.date > b.date ? 1 : -1));

  if (!mine.length) {
    container.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📋</div>
      <h4>No Appointments Yet</h4>
      <p>Book your first appointment with one of our specialists above.</p>
    </div>`;
    return;
  }

  const today = todayStr();
  container.innerHTML = mine.map(a => {
    const isPast = a.date < today;
    const borderClass = `status-${a.status}-border`;

    return `<div class="appt-card ${borderClass}">
      <div class="appt-card-header">
        <div class="appt-doctor-info">
          <h4>${a.doctorName}</h4>
          <span class="appt-spec">${a.specialization}</span>
        </div>
        ${statusBadge(a.status)}
      </div>
      <div class="appt-datetime">
        <span class="appt-detail-item"><span class="detail-icon">📅</span>${fmtDate(a.date)}</span>
        <span class="appt-detail-item"><span class="detail-icon">🕐</span>${a.slot}</span>
      </div>
      <div class="appt-reason">🩺 ${a.reason}</div>
      <div class="appt-card-footer">
        <div class="appt-fee">Fee: <strong>$${a.fee}</strong></div>
        ${a.status === 'pending' && !isPast
          ? `<button class="btn btn-sm btn-cancel-action" onclick="App.cancelPatientAppt('${a.id}')">Cancel</button>`
          : ''}
      </div>
    </div>`;
  }).join('');
}

/* ─── Patient filters ─── */
function setupPatientFilters() {
  $('specializationFilter').addEventListener('change', applyDoctorFilters);
  $('doctorSearch').addEventListener('input', applyDoctorFilters);
}

function applyDoctorFilters() {
  const spec  = $('specializationFilter').value;
  const query = $('doctorSearch').value.trim().toLowerCase();

  let filtered = [...state.doctors];

  if (spec !== 'all') {
    filtered = filtered.filter(d => d.specialization === spec);
  }

  if (query) {
    filtered = filtered.filter(d =>
      d.name.toLowerCase().includes(query) ||
      d.specialization.toLowerCase().includes(query)
    );
  }

  renderDoctorsGrid(filtered);
}

/* ═══════════════════════════════════════════════════════
   DOCTOR VIEW
═══════════════════════════════════════════════════════ */
function renderDoctorView() {
  populateDoctorSelector();
  renderDoctorDashboard();
}

function populateDoctorSelector() {
  const sel = $('doctorViewSelector');
  if (!sel || sel.options.length > 0) return;

  state.doctors.forEach(doc => {
    const opt = document.createElement('option');
    opt.value = doc.id;
    opt.textContent = `${doc.name} — ${doc.specialization}`;
    if (doc.id === state.currentDoctorId) opt.selected = true;
    sel.appendChild(opt);
  });

  sel.addEventListener('change', () => {
    state.currentDoctorId = sel.value;
    renderDoctorDashboard();
  });
}

function renderDoctorDashboard() {
  const doc = state.doctors.find(d => d.id === state.currentDoctorId);
  if (!doc) return;

  // Update hero name
  const heroName = $('doctorHeroName');
  if (heroName) heroName.textContent = doc.name.replace('Dr. ', '');

  renderDoctorInfoCard(doc);
  renderDoctorStats(doc);
  renderDoctorSchedule(doc);
}

function renderDoctorInfoCard(doc) {
  const el = $('doctorInfoCard');
  if (!el) return;

  el.innerHTML = `
    <div class="doc-info-avatar" style="background:${doc.color};">${doc.initials}</div>
    <div class="doc-info-content">
      <h3>${doc.name}</h3>
      <p class="doc-info-qual">${doc.qualification}</p>
      <div class="doc-info-meta">
        <span class="doc-meta-chip">🩺 ${doc.specialization}</span>
        <span class="doc-meta-chip">⏱️ ${doc.experience} experience</span>
        <span class="doc-meta-chip">⭐ ${doc.rating} rating (${doc.reviews} reviews)</span>
        <span class="doc-meta-chip">💰 $${doc.fee} / visit</span>
      </div>
      <p style="font-size:0.85rem;color:var(--text-muted);margin-top:12px;line-height:1.6;">${doc.bio}</p>
    </div>`;
}

function renderDoctorStats(doc) {
  const el = $('doctorStatsRow');
  if (!el) return;

  const appts = state.appointments.filter(a => a.doctorId === doc.id);
  const today  = todayStr();
  const todayAppts    = appts.filter(a => a.date === today && a.status !== 'cancelled');
  const upcoming      = appts.filter(a => a.date >= today && a.status !== 'cancelled');
  const approved      = appts.filter(a => a.status === 'approved');
  const totalRevenue  = appts.filter(a => a.status === 'completed').reduce((s, a) => s + a.fee, 0);

  const statsData = [
    { value: todayAppts.length,   label: "Today's Patients",   icon: '👤', color: '#e3f0fd' },
    { value: upcoming.length,     label: 'Upcoming',            icon: '📅', color: '#e7f8f3' },
    { value: approved.length,     label: 'Confirmed',           icon: '✅', color: '#e7f8f3' },
    { value: `$${totalRevenue}`,  label: 'Revenue Earned',      icon: '💰', color: '#fff8e1' },
  ];

  el.innerHTML = statsData.map(s => `
    <div class="doc-stat-card">
      <div class="doc-stat-value">${s.value}</div>
      <div class="doc-stat-label">${s.label}</div>
    </div>`).join('');
}

function renderDoctorSchedule(doc) {
  const today     = todayStr();
  const todayLabel = $('todayDateLabel');
  if (todayLabel) todayLabel.textContent = fmtDate(today);

  const all    = state.appointments.filter(a => a.doctorId === doc.id);
  const todayA = all.filter(a => a.date === today && a.status !== 'cancelled');
  const upcom  = all.filter(a => a.date > today && a.status !== 'cancelled');

  renderScheduleCards($('doctorSchedule'), todayA, 'No appointments scheduled for today.');
  renderScheduleCards($('doctorAllAppointments'), upcom, 'No upcoming appointments found.');
}

function renderScheduleCards(container, appts, emptyMsg) {
  if (!container) return;

  if (!appts.length) {
    container.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📭</div>
      <h4>${emptyMsg}</h4>
      <p>Check back later or review another doctor's dashboard.</p>
    </div>`;
    return;
  }

  container.innerHTML = appts.map(a => `
    <div class="schedule-card status-${a.status}">
      <div>
        <div class="sched-patient-name">${a.patientName}</div>
        <div class="sched-patient-meta">Age: ${a.patientAge} &nbsp;|&nbsp; 📞 ${a.patientPhone}</div>
      </div>
      <div class="sched-time-row">
        <span class="sched-time-badge">🕐 ${a.slot}</span>
        <span style="font-size:0.78rem;color:var(--text-muted);">📅 ${fmtDate(a.date)}</span>
      </div>
      <div class="sched-reason">🩺 ${a.reason}${a.notes ? ` — ${a.notes}` : ''}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        ${statusBadge(a.status)}
        <div class="sched-actions">
          ${a.status === 'pending'
            ? `<button class="btn btn-sm btn-approve" onclick="App.changeStatus('${a.id}','approved')">Approve</button>
               <button class="btn btn-sm btn-cancel-action" onclick="App.changeStatus('${a.id}','cancelled')">Cancel</button>`
            : ''}
          ${a.status === 'approved'
            ? `<button class="btn btn-sm btn-complete" onclick="App.changeStatus('${a.id}','completed')">Complete</button>`
            : ''}
        </div>
      </div>
    </div>`).join('');
}

/* ═══════════════════════════════════════════════════════
   ADMIN VIEW
═══════════════════════════════════════════════════════ */
function renderAdminView() {
  populateAdminDoctorFilter();
  renderAdminStats();
  renderAdminTable();
}

function populateAdminDoctorFilter() {
  const sel = $('adminDoctorFilter');
  if (!sel) return;

  // Only build it once
  if (sel.querySelectorAll('option').length > 1) return;

  state.doctors.forEach(doc => {
    const opt = document.createElement('option');
    opt.value = doc.id;
    opt.textContent = doc.name;
    sel.appendChild(opt);
  });
}

function renderAdminStats() {
  const el = $('adminStats');
  if (!el) return;

  const appts = state.appointments;
  const count = (status) => appts.filter(a => a.status === status).length;

  const data = [
    { value: appts.length,         label: 'Total Appointments', icon: '📋', bg: '#e3f0fd', iconBg: '#0066cc' },
    { value: count('pending'),     label: 'Pending Review',      icon: '⏳', bg: '#fffbeb', iconBg: '#f59e0b' },
    { value: count('approved'),    label: 'Approved',            icon: '✅', bg: '#ecfdf5', iconBg: '#10b981' },
    { value: count('cancelled'),   label: 'Cancelled',           icon: '❌', bg: '#fff1f2', iconBg: '#ef4444' },
    { value: count('completed'),   label: 'Completed',           icon: '✔',  bg: '#eff6ff', iconBg: '#3b82f6' },
    {
      value: '$' + appts.filter(a => a.status !== 'cancelled').reduce((s, a) => s + a.fee, 0).toLocaleString(),
      label: 'Total Revenue',
      icon: '💰',
      bg: '#fffbeb',
      iconBg: '#f59e0b'
    },
  ];

  el.innerHTML = data.map(d => `
    <div class="admin-stat-card">
      <div class="admin-stat-icon" style="background:${d.bg};font-size:1.4rem;display:flex;align-items:center;justify-content:center;width:52px;height:52px;border-radius:var(--r-md);">
        ${d.icon}
      </div>
      <div class="admin-stat-info">
        <div class="admin-stat-value">${d.value}</div>
        <div class="admin-stat-label">${d.label}</div>
      </div>
    </div>`).join('');
}

function renderAdminTable() {
  const tbody  = $('adminTableBody');
  if (!tbody) return;

  const statusFilter  = $('adminStatusFilter')?.value || 'all';
  const doctorFilter  = $('adminDoctorFilter')?.value || 'all';

  let appts = [...state.appointments];
  if (statusFilter !== 'all') appts = appts.filter(a => a.status === statusFilter);
  if (doctorFilter !== 'all') appts = appts.filter(a => a.doctorId === doctorFilter);

  if (!appts.length) {
    tbody.innerHTML = `<tr>
      <td colspan="9">
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <h4>No Appointments Found</h4>
          <p>Adjust the filters above to see appointments.</p>
        </div>
      </td>
    </tr>`;
    return;
  }

  tbody.innerHTML = appts.map(a => `
    <tr id="row-${a.id}">
      <td class="td-id">${a.id}</td>
      <td class="td-patient">${a.patientName}<br><span style="font-size:0.75rem;color:var(--text-muted);font-weight:400;">Age ${a.patientAge} | ${a.patientPhone}</span></td>
      <td class="td-doctor">${a.doctorName}</td>
      <td>${a.specialization}</td>
      <td>${fmtDate(a.date)}</td>
      <td><strong>${a.slot}</strong></td>
      <td class="td-wrap">${a.reason}${a.notes ? `<br><span style="font-size:0.75rem;color:var(--text-muted);">${a.notes}</span>` : ''}</td>
      <td id="badge-${a.id}">${statusBadge(a.status)}</td>
      <td>
        <div class="table-actions">
          ${a.status === 'pending'
            ? `<button class="btn btn-sm btn-approve" onclick="App.changeStatus('${a.id}','approved')">Approve</button>
               <button class="btn btn-sm btn-cancel-action" onclick="App.changeStatus('${a.id}','cancelled')">Cancel</button>`
            : ''}
          ${a.status === 'approved'
            ? `<button class="btn btn-sm btn-complete" onclick="App.changeStatus('${a.id}','completed')">Complete</button>
               <button class="btn btn-sm btn-cancel-action" onclick="App.changeStatus('${a.id}','cancelled')">Cancel</button>`
            : ''}
          ${a.status === 'cancelled' || a.status === 'completed'
            ? `<span style="font-size:0.78rem;color:var(--text-muted);">No actions</span>`
            : ''}
        </div>
      </td>
    </tr>`).join('');
}

/* ═══════════════════════════════════════════════════════
   BOOKING MODAL
═══════════════════════════════════════════════════════ */
function setupModal() {
  const overlay = $('bookingModal');
  const closeBtn = $('closeModal');
  const cancelBtn = $('cancelBookingBtn');
  const confirmBtn = $('confirmBookingBtn');

  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  confirmBtn.addEventListener('click', handleConfirmBooking);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  $('appointmentDate').addEventListener('change', () => {
    if (state.selectedDoctor) renderSlots(state.selectedDoctor);
  });
}

function openBookingModal(doctorId) {
  const doc = state.doctors.find(d => d.id === doctorId);
  if (!doc) return;

  state.selectedDoctor = doc;
  state.selectedSlot   = null;

  // Set modal header
  $('modalTitle').textContent = `Book with ${doc.name}`;
  $('modalSubtitle').textContent = doc.specialization;

  // Doctor summary banner
  $('modalDoctorSummary').innerHTML = `
    <div class="modal-doc-avatar" style="background:${doc.color};">${doc.initials}</div>
    <div class="modal-doc-info">
      <h4>${doc.name}</h4>
      <div>${doc.specialization} · ⭐ ${doc.rating} rating</div>
      <div class="modal-doc-fee">Consultation fee: <strong>$${doc.fee}</strong></div>
    </div>`;

  // Fee display in footer
  $('bookingFeeDisplay').innerHTML = `
    <span class="fee-label-small">Consultation Fee</span>
    <span class="fee-total">$${doc.fee}</span>`;

  // Pre-fill form
  $('patientName').value = 'John Doe';
  $('patientAge').value  = '45';
  $('patientPhone').value = '+1 (555) 123-4567';
  $('patientEmail').value = '';
  $('additionalNotes').value = '';
  $('visitReason').value = 'General Checkup';

  // Set min date
  $('appointmentDate').value = '';
  $('appointmentDate').min   = todayStr();

  // Clear slots
  $('slotsGrid').innerHTML   = '';
  $('slotsGrid').classList.remove('has-slots');
  $('slotHint').style.display = '';

  // Open modal
  $('bookingModal').classList.add('active');
  document.body.style.overflow = 'hidden';

  // Focus first field
  setTimeout(() => $('patientName').focus(), 300);
}

function closeModal() {
  $('bookingModal').classList.remove('active');
  document.body.style.overflow = '';
  state.selectedDoctor = null;
  state.selectedSlot   = null;
}

function renderSlots(doc) {
  const grid     = $('slotsGrid');
  const dateVal  = $('appointmentDate').value;
  const hint     = $('slotHint');

  if (!dateVal) {
    grid.innerHTML = '';
    hint.style.display = '';
    return;
  }

  hint.style.display = 'none';
  grid.classList.add('has-slots');

  // Slots already booked for this doctor on this date
  const bookedSlots = new Set(
    state.appointments
      .filter(a => a.doctorId === doc.id && a.date === dateVal && a.status !== 'cancelled')
      .map(a => a.slot)
  );

  grid.innerHTML = doc.slots.map(slot => {
    const isBooked   = bookedSlots.has(slot);
    const isSelected = state.selectedSlot === slot;
    const cls = ['slot-btn', isBooked ? 'booked' : '', isSelected ? 'selected' : ''].join(' ').trim();
    return `<button class="${cls}" data-slot="${slot}" ${isBooked ? 'disabled aria-label="' + slot + ' — already booked"' : `aria-label="${slot} — available"`}>
      ${slot}${isBooked ? ' ✗' : ''}
    </button>`;
  }).join('');

  // Attach click listeners
  grid.querySelectorAll('.slot-btn:not(.booked)').forEach(btn => {
    btn.addEventListener('click', () => selectSlot(btn.dataset.slot));
  });
}

function selectSlot(slot) {
  state.selectedSlot = slot;

  $('slotsGrid').querySelectorAll('.slot-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.slot === slot);
  });
}

async function handleConfirmBooking() {
  const doc  = state.selectedDoctor;
  if (!doc) return;

  const patientName  = $('patientName').value.trim();
  const patientAge   = $('patientAge').value.trim();
  const patientPhone = $('patientPhone').value.trim();
  const date         = $('appointmentDate').value;
  const slot         = state.selectedSlot;
  const reason       = $('visitReason').value;
  const notes        = $('additionalNotes').value.trim();

  // Validation
  if (!patientName) { toast('Validation Error', 'Please enter the patient\'s full name.', 'error'); $('patientName').focus(); return; }
  if (!patientAge)  { toast('Validation Error', 'Please enter patient age.', 'error'); $('patientAge').focus(); return; }
  if (!patientPhone){ toast('Validation Error', 'Please enter a contact phone number.', 'error'); $('patientPhone').focus(); return; }
  if (!date)        { toast('Validation Error', 'Please select a preferred date.', 'error'); $('appointmentDate').focus(); return; }
  if (!slot)        { toast('Validation Error', 'Please select a time slot.', 'error'); return; }

  const btn = $('confirmBookingBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="loading"></span> Booking…';

  try {
    const newAppt = await api.post('/appointments', {
      doctorId: doc.id,
      patientName,
      patientAge,
      patientPhone,
      date,
      slot,
      reason,
      notes,
    });

    state.appointments.push(newAppt);

    closeModal();
    toast('Booking Confirmed! 🎉', `Your appointment with ${doc.name} on ${fmtDate(date)} at ${slot} is now pending approval.`, 'success', 6000);

    // Refresh current view
    updateHeroStats();
    renderPatientAppointments();
    if (state.role === 'admin') { renderAdminStats(); renderAdminTable(); }
    if (state.role === 'doctor' && state.currentDoctorId === doc.id) renderDoctorDashboard();

  } catch (err) {
    toast('Booking Failed', err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Confirm Booking <span class="btn-arrow">→</span>';
  }
}

/* ═══════════════════════════════════════════════════════
   STATUS CHANGES (Admin & Doctor)
═══════════════════════════════════════════════════════ */
async function changeStatus(id, newStatus) {
  const appt = state.appointments.find(a => a.id === id);
  if (!appt) return;

  const statusLabels = { approved: 'approved', cancelled: 'cancelled', completed: 'completed' };

  try {
    const updated = await api.put(`/appointments/${id}`, { status: newStatus });

    // Update local state
    const idx = state.appointments.findIndex(a => a.id === id);
    if (idx !== -1) state.appointments[idx] = updated;

    // Refresh the relevant badge inline for admin (no full re-render)
    const badge = $(`badge-${id}`);
    if (badge) badge.innerHTML = statusBadge(newStatus);

    // Re-render table and stats (handles action buttons too)
    if (state.role === 'admin') { renderAdminStats(); renderAdminTable(); }
    if (state.role === 'doctor') renderDoctorSchedule(state.doctors.find(d => d.id === state.currentDoctorId));
    if (state.role === 'patient') renderPatientAppointments();

    const msgs = {
      approved:  [`Appointment Approved`, `${appt.patientName}'s appointment has been confirmed.`],
      cancelled: [`Appointment Cancelled`, `The appointment has been removed from the schedule.`],
      completed: [`Marked as Complete`, `${appt.patientName}'s appointment is now complete.`],
    };

    const [title, msg] = msgs[newStatus] || [`Status Updated`, `Appointment status changed to ${newStatus}.`];
    toast(title, msg, newStatus === 'cancelled' ? 'warning' : 'success');

  } catch (err) {
    toast('Update Failed', err.message, 'error');
  }
}

async function cancelPatientAppt(id) {
  if (!confirm('Cancel this appointment?')) return;
  await changeStatus(id, 'cancelled');
}

/* ═══════════════════════════════════════════════════════
   GLOBAL REFRESH
═══════════════════════════════════════════════════════ */
async function refreshAll() {
  toast('Refreshing…', 'Fetching latest data from server.', 'info', 2000);

  await loadDoctors();
  await loadAppointments();

  const role = state.role;
  if (role === 'patient')  renderPatientView();
  if (role === 'doctor')   renderDoctorDashboard();
  if (role === 'admin')    renderAdminView();

  updateHeroStats();
}

/* ═══════════════════════════════════════════════════════
   MIN DATE SETUP
═══════════════════════════════════════════════════════ */
function setMinDate() {
  const el = $('appointmentDate');
  if (el) el.min = todayStr();
}

/* ═══════════════════════════════════════════════════════
   PUBLIC APP OBJECT (for HTML onclick handlers)
═══════════════════════════════════════════════════════ */
window.App = {
  changeStatus,
  cancelPatientAppt,
  refreshAll,
  openBookingModal,
};

/* ═══════════════════════════════════════════════════════
   BOOT
═══════════════════════════════════════════════════════ */
async function boot() {
  // Show loading state for doctors grid
  const grid = $('doctorsGrid');
  if (grid) {
    grid.innerHTML = `<div class="empty-state"><span class="loading" style="width:32px;height:32px;border-width:3px;"></span></div>`;
  }

  setupNavigation();
  setupModal();
  setMinDate();
  setupPatientFilters();

  await loadDoctors();
  await loadAppointments();

  // Render initial patient view
  renderPatientView();

  // Setup admin filter listeners (they may already exist in DOM)
  const adminStatus = $('adminStatusFilter');
  if (adminStatus) adminStatus.addEventListener('change', renderAdminTable);

  const adminDoctor = $('adminDoctorFilter');
  if (adminDoctor) adminDoctor.addEventListener('change', renderAdminTable);
}

document.addEventListener('DOMContentLoaded', boot);
