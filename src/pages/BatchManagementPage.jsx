import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { useSelector } from 'react-redux';

const BatchManagementPage = ({ orgSlug }) => {
  const { user } = useSelector((state) => state.auth);
  const [batches, setBatches] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedBatchId, setSelectedBatchId] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);

  const [batchName, setBatchName] = useState("");
  const [year, setYear] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [editingBatch, setEditingBatch] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedBatch, setSelectedBatch] = useState(null);
  const [newTeacherName, setNewTeacherName] = useState("");
  const [newTeacherEmail, setNewTeacherEmail] = useState("");
  const [newTeacherPassword, setNewTeacherPassword] = useState("");

  const [batchStudents, setBatchStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const gradients = [
    "linear-gradient(135deg, #4f46e5, #3b82f6)",
    "linear-gradient(135deg, #059669, #10b981)",
    "linear-gradient(135deg, #dc2626, #ef4444)",
    "linear-gradient(135deg, #ea580c, #f97316)",
    "linear-gradient(135deg, #7c3aed, #a855f7)",
    "linear-gradient(135deg, #0891b2, #06b6d4)"
  ];

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

    try {
      const [batchesRes, teachersRes] = await Promise.all([
        API.get(`${orgSlug}/admin/batches/all`, { headers }),
        API.get(`${orgSlug}/admin/teachers`, { headers })
      ]);

      if (batchesRes?.data && Array.isArray(batchesRes.data)) {
        setBatches(batchesRes.data);
      } else {
        setBatches([]);
      }

      if (teachersRes?.data) {
        const fetchedTeachers = Array.isArray(teachersRes.data)
          ? teachersRes.data
          : (teachersRes.data.content || []);
        setTeachers(fetchedTeachers);
      }

    } catch (error) {
      console.error("Error fetching data:", error);
      setBatches([]);
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orgSlug) {
      fetchData();
    }
  }, [orgSlug]);

  const fetchStudentsByBatchId = async (batchId) => {
    setLoadingStudents(true);
    try {
      const token = localStorage.getItem("token");

      const response = await API.get(`/enrollments/${orgSlug}/admin/batches/students/${batchId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      let studentsData = [];
      if (Array.isArray(response.data)) {
        studentsData = response.data;
      } else if (response.data?.content && Array.isArray(response.data.content)) {
        studentsData = response.data.content;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        studentsData = response.data.data;
      }

      setBatchStudents(studentsData);

    } catch (error) {
      console.error("Error fetching students from enrollment:", error);
      setBatchStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const getFilteredBatches = () => {
    let filtered = batches;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(batch =>
        batch.name.toLowerCase().includes(term)
      );
    }

    if (selectedBatchId !== 'All') {
      filtered = filtered.filter(batch =>
        batch.id === parseInt(selectedBatchId)
      );
    }

    return filtered;
  };

  const filteredBatches = getFilteredBatches();

  const getTeachersByBatchId = (batchId) => {
    return teachers.filter(teacher => {
      const teacherBatchId = teacher.batchId || teacher.batch?.id || teacher.batch_id;
      return teacher.role?.toLowerCase() === 'teacher' && teacherBatchId === batchId;
    });
  };

  const batchTeachers = selectedBatch ? getTeachersByBatchId(selectedBatch.id) : [];

  const openTeacherModal = (batch) => {
    setSelectedBatch(batch);
    setShowTeacherModal(true);
  };

  const openStudentModal = async (batch) => {
    setSelectedBatch(batch);
    setShowStudentModal(true);
    await fetchStudentsByBatchId(batch.id);
  };

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    if (!batchName.trim()) {
      alert("Please enter batch name");
      return;
    }

    if (!year) {
      alert("Please select year");
      return;
    }

    if (!joinCode.trim()) {
      alert("Please enter join code");
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");

      const batchData = {
        name: batchName,
        year: year,
        joinCode: joinCode.trim().toUpperCase(),
        createdAt: new Date().toISOString()
      };

      const response = await API.post(`${orgSlug}/admin/batches/create`, batchData, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log("Created batch:", response.data);
      alert("✨ Batch Created Successfully!");

      resetForm();
      setShowCreateModal(false);
      fetchData();

    } catch (error) {
      console.error("Create Batch Error:", error);
      let errorMessage = "Failed to create batch.";
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateBatch = async (e) => {
    e.preventDefault();
    if (!editingBatch?.name?.trim()) {
      alert("Please enter batch name");
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("token");

      await API.put(`${orgSlug}/admin/batches/update/${editingBatch.id}`, {
        name: editingBatch.name,
        year: editingBatch.year,
        joinCode: editingBatch.joinCode || null
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      alert("📝 Batch Updated Successfully!");
      setEditingBatch(null);
      setShowEditModal(false);
      fetchData();

    } catch (error) {
      console.error("Update Batch Error:", error);
      alert(error.response?.data?.message || "Failed to update batch.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBatch = async (batchId, batchName) => {
    if (!window.confirm(`Are you sure you want to delete "${batchName}" batch?`)) return;

    try {
      const token = localStorage.getItem("token");
      await API.delete(`${orgSlug}/admin/batches/delete/${batchId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      alert("✅ Batch deleted successfully!");
      fetchData();
    } catch (error) {
      console.error("Delete Error:", error);
      alert(error.response?.data?.message || "Something went wrong");
    }
  };

  const handleRegisterTeacher = async (e) => {
    e.preventDefault();
    if (!newTeacherName.trim() || !newTeacherEmail.trim() || !newTeacherPassword.trim()) {
      alert("Please fill in all fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", newTeacherName);
      formData.append("email", newTeacherEmail);
      formData.append("password", newTeacherPassword);
      formData.append("role", "Teacher");
      formData.append("batchId", selectedBatch.id);

      const response = await API.post(`/${orgSlug}/users/register`, formData);
      console.log("Register response:", response.data);

      alert(`✨ Teacher "${newTeacherName}" registered successfully for batch "${selectedBatch.name}"!`);

      setNewTeacherName("");
      setNewTeacherEmail("");
      setNewTeacherPassword("");

      await fetchData();

    } catch (error) {
      console.error("Register Teacher Error:", error);
      alert(error.response?.data?.message || "Failed to register teacher.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (teacher) => {
    if (!window.confirm(`Remove "${teacher.name}" from this batch?`)) return;

    try {
      const token = localStorage.getItem("token");

      await API.delete(`/${orgSlug}/users/delete/${teacher.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      alert(`✅ Teacher "${teacher.name}" removed successfully!`);

      await fetchData();

    } catch (err) {
      console.error("Delete Error:", err);
      alert("Failed to remove teacher.");
    }
  };

  const resetForm = () => {
    setBatchName("");
    setYear("");
    setJoinCode("");
  };

  const openEditModal = (batch) => {
    setEditingBatch({ ...batch });
    setShowEditModal(true);
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const resetFilters = () => {
    setSelectedBatchId('All');
    setSearchTerm('');
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h4 className="fw-bold text-dark mb-1">Batches Management</h4>
        </div>
        <button
          onClick={openCreateModal}
          className="btn btn-primary px-4 py-2 rounded-3 fw-bold shadow-sm"
        >
          ➕ Create Batch
        </button>
      </div>

      {/* Filter */}
      <div className="card border-0 shadow-sm p-3 rounded-4 bg-white mb-4">
        <div className="row align-items-center g-3">
          <div className="col-md-5">
            <div className="d-flex align-items-center gap-2">
              <span className="fw-bold text-muted small">📋 Batch:</span>
              <select
                className="form-select form-select-sm"
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
              >
                <option value="All">📚 All Batches</option>
                {batches.map(batch => (
                  <option key={batch.id} value={batch.id}>
                    📘 {batch.name} {batch.year && `(${batch.year})`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="text-muted mt-2">Loading batches...</p>
        </div>
      ) : filteredBatches.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-4 shadow-sm">
          <div style={{ fontSize: '64px' }}>📋</div>
          <h5 className="mt-3 text-muted">
            {searchTerm || selectedBatchId !== 'All'
              ? `No batches match your filters`
              : 'No batches created yet'}
          </h5>
          <p className="text-muted small">
            {searchTerm || selectedBatchId !== 'All'
              ? 'Try adjusting your search or filters'
              : 'Click "Create Batch" to get started'}
          </p>
          {(searchTerm || selectedBatchId !== 'All') && (
            <button onClick={resetFilters} className="btn btn-outline-primary btn-sm mt-2">
              Clear All Filters
            </button>
          )}
          {!(searchTerm || selectedBatchId !== 'All') && (
            <button onClick={openCreateModal} className="btn btn-primary btn-sm mt-2">
              Create Your First Batch
            </button>
          )}
        </div>
      ) : (
        <div className="row g-4">
          {filteredBatches.map((batch, index) => (
            <div key={batch.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
              <div className="card h-100 shadow-sm border-0 rounded-4 overflow-hidden">

                <div className="p-4 text-white" style={{ background: gradients[index % gradients.length] }}>
                  <h5 className="card-title mb-1 fw-bold text-truncate">{batch.name}</h5>
                  <div className="d-flex gap-2 mt-2 flex-wrap">
                    <span className="badge bg-white text-dark px-3 py-1">
                      📅 {batch.year}
                    </span>
                    <span className="badge bg-light text-dark px-3 py-1">
                      🔑 {batch.joinCode || "No Code"}
                    </span>
                  </div>
                </div>

                <div className="card-body p-3 bg-white">
                  <div className="row g-1 mt-1">
                    <div className="col-6">
                      <button
                        onClick={() => openTeacherModal(batch)}
                        className="btn btn-sm btn-outline-primary w-100"
                        style={{ fontSize: '11px', padding: '5px 4px' }}
                      >
                        Teachers
                      </button>
                    </div>
                    <div className="col-6">
                      <button
                        onClick={() => openStudentModal(batch)}
                        className="btn btn-sm btn-outline-success w-100"
                        style={{ fontSize: '11px', padding: '5px 4px' }}
                      >
                        Students
                      </button>
                    </div>
                    <div className="col-6">
                      <button
                        onClick={() => openEditModal(batch)}
                        className="btn btn-sm btn-outline-secondary w-100"
                        style={{ fontSize: '11px', padding: '5px 4px' }}
                      >
                        ✏️ Edit
                      </button>
                    </div>
                    <div className="col-6">
                      <button
                        onClick={() => handleDeleteBatch(batch.id, batch.name)}
                        className="btn btn-sm btn-outline-danger w-100"
                        style={{ fontSize: '11px', padding: '5px 4px' }}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', position: 'fixed', inset: 0, zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <div className="modal-header bg-primary text-white border-0 rounded-top-4">
                <h5 className="modal-title fw-bold">Create New Batch</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowCreateModal(false)}></button>
              </div>
              <form onSubmit={handleCreateBatch}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-secondary">Batch Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={batchName}
                      onChange={(e) => setBatchName(e.target.value)}
                      placeholder="e.g. Java Batch 1"
                      required
                      autoFocus
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-secondary">Year *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      placeholder="e.g. 2024, 2024-2025"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-secondary">Join Code *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="e.g. BATCH-JAVA-2024"
                      required
                    />
                    <small className="text-muted">Enter a unique join code for this batch</small>
                  </div>
                </div>
                <div className="modal-footer border-0 pb-4 pe-4">
                  <button type="button" className="btn btn-light px-4" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary px-4" disabled={isSubmitting}>
                    {isSubmitting ? "Creating..." : "Create Batch"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingBatch && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', position: 'fixed', inset: 0, zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <div className="modal-header bg-warning text-dark border-0 rounded-top-4">
                <h5 className="modal-title fw-bold">Edit Batch</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleUpdateBatch}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-secondary">Batch Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={editingBatch.name}
                      onChange={(e) => setEditingBatch({ ...editingBatch, name: e.target.value })}
                      required
                      autoFocus
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-secondary">Year *</label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={editingBatch.year || ""}
                      onChange={(e) => setEditingBatch({ ...editingBatch, year: e.target.value })}
                      placeholder="e.g. 2024, 2024-2025"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-bold small text-secondary">Join Code</label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={editingBatch.joinCode || ""}
                      onChange={(e) => setEditingBatch({ ...editingBatch, joinCode: e.target.value.toUpperCase() })}
                      placeholder="Optional"
                    />
                    <small className="text-muted">Leave empty to remove join code</small>
                  </div>
                </div>
                <div className="modal-footer border-0 pb-4 pe-4">
                  <button type="button" className="btn btn-light px-4" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-warning px-4" disabled={isSubmitting}>
                    {isSubmitting ? "Updating..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showTeacherModal && selectedBatch && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', position: 'fixed', inset: 0, zIndex: 1050, overflowY: 'auto', padding: '20px' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content rounded-4">
              <div className="modal-header bg-dark text-white border-0 rounded-top-4">
                <h5 className="modal-title fw-bold">👨‍🏫 Teacher Management - {selectedBatch.name}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowTeacherModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <div className="bg-light p-4 rounded-3 mb-4">
                  <h6 className="fw-bold mb-3">📝 Add New Teacher for {selectedBatch.name}</h6>
                  <form onSubmit={handleRegisterTeacher}>
                    <div className="row g-3">
                      <div className="col-md-3">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Full Name"
                          value={newTeacherName}
                          onChange={(e) => setNewTeacherName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-4">
                        <input
                          type="email"
                          className="form-control"
                          placeholder="Email Address"
                          value={newTeacherEmail}
                          onChange={(e) => setNewTeacherEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-3">
                        <input
                          type="password"
                          className="form-control"
                          placeholder="Password"
                          value={newTeacherPassword}
                          onChange={(e) => setNewTeacherPassword(e.target.value)}
                          required
                        />
                      </div>
                      <div className="col-md-2">
                        <button type="submit" className="btn btn-primary w-100" disabled={isSubmitting}>
                          Add
                        </button>
                      </div>
                    </div>
                  </form>
                </div>

                <h6 className="fw-bold mb-3">👥 Teachers in this Batch</h6>
                <div className="table-responsive border rounded-3">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="py-3 px-3">ID</th>
                        <th className="py-3 px-3">Name</th>
                        <th className="py-3 px-3">Email</th>
                        <th className="py-3 px-3 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batchTeachers.length === 0 ? (
                        <tr><td colSpan="5" className="text-center py-4 text-muted">
                          No teachers assigned to this batch yet
                        </td></tr>
                      ) : (
                        batchTeachers.map(teacher => (
                          <tr key={teacher.id}>
                            <td className="px-3">#{teacher.id}</td>
                            <td className="px-3 fw-semibold">{teacher.name}</td>
                            <td className="px-3 text-muted">{teacher.email}</td>
                            <td className="px-3 text-end">
                              <button
                                onClick={() => handleDeleteTeacher(teacher)}
                                className="btn btn-sm btn-outline-danger"
                              >
                                🗑️ Remove
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer border-0 pb-4 pe-4">
                <button type="button" className="btn btn-secondary px-4" onClick={() => setShowTeacherModal(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showStudentModal && selectedBatch && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', position: 'fixed', inset: 0, zIndex: 1050, overflowY: 'auto', padding: '20px' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content rounded-4">
              <div className="modal-header bg-success text-white border-0 rounded-top-4">
                <h5 className="modal-title fw-bold">👨‍🎓 Student Management - {selectedBatch.name}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowStudentModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                {loadingStudents ? (
                  <div className="text-center py-4">
                    <div className="spinner-border text-success" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="text-muted mt-2">Loading students...</p>
                  </div>
                ) : (
                  <>
                    <div className="bg-light p-3 rounded-3 mb-3">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h6 className="fw-bold mb-0">📊 Total Students</h6>
                          <small className="text-muted">Students enrolled in this batch</small>
                        </div>
                        <span className="badge bg-success text-white fs-6 px-3 py-2">
                          {batchStudents.length}
                        </span>
                      </div>
                    </div>

                    <h6 className="fw-bold mb-3">👥 Students in this Batch</h6>
                    <div className="table-responsive border rounded-3">
                      <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th className="py-3 px-3">#</th>
                            <th className="py-3 px-3">Student Name</th>
                            <th className="py-3 px-3">Email</th>
                            <th className="py-3 px-3">Enrolled Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {batchStudents.length === 0 ? (
                            <tr>
                              <td colSpan="4" className="text-center py-4 text-muted">
                                No students enrolled in this batch yet
                              </td>
                            </tr>
                          ) : (
                            batchStudents.map((student, index) => (
                              <tr key={student.id}>
                                <td className="px-3">{index + 1}</td>
                                <td className="px-3 fw-semibold">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center"
                                      style={{ width: '30px', height: '30px', fontSize: '12px' }}>
                                      {student.name ? student.name.charAt(0).toUpperCase() : 'S'}
                                    </div>
                                    {student.name || 'Unknown Student'}
                                  </div>
                                </td>
                                <td className="px-3 text-muted">{student.email || '-'}</td>
                                <td className="px-3 text-muted" style={{ fontSize: '12px' }}>
                                  {student.enrolledAt ?
                                    new Date(student.enrolledAt).toLocaleDateString() :
                                    student.createdAt ?
                                      new Date(student.createdAt).toLocaleDateString() :
                                      '-'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer border-0 pb-4 pe-4">
                <button type="button" className="btn btn-secondary px-4" onClick={() => setShowStudentModal(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchManagementPage;